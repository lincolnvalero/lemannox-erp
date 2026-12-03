'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase-server';
import type { OrdemServico, OsItem, QuoteItem } from '@/lib/types';
import { maoDeObraDaTabela } from '@/lib/coifa-calculator';
import { getCalculatorReferenceData } from '@/app/(dashboard)/calculator/actions';

function rowToOrdem(row: Record<string, unknown>): OrdemServico {
  // Suporte para dados com join de quotes (getOrdensServico) ou sem (create/update)
  const q = (row.quotes as Record<string, unknown> | null) ?? null;
  const deliveryRaw = (q?.manufacturing_deadline as string) || (q?.delivery_time as string) || undefined;

  // Descrição: usa customItems da OS se existir, senão os items do orçamento vinculado
  const customItems = (row.custom_items as Array<{ name: string }> | null) ?? null;
  const quoteItems = (q?.items as Array<{ name: string }> | null) ?? null;
  const itemSource = (customItems && customItems.length > 0 ? customItems : quoteItems) ?? [];
  const description = itemSource
    .map(i => i.name?.trim())
    .filter(Boolean)
    .join(', ') || undefined;

  return {
    id: row.id as string,
    osNumber: row.os_number as number,
    quoteId: (row.quote_id as string) || undefined,
    quoteNumber: (q?.quote_number as number) || undefined,
    customerName: (q?.customer_name as string) || undefined,
    obra: (q?.obra as string) || undefined,
    description,
    status: row.status as OrdemServico['status'],
    notes: (row.notes as string) || undefined,
    customItems: (row.custom_items as OrdemServico['customItems']) ?? null,
    operador: (row.operador as string) || undefined,
    maoDeObra: row.mao_de_obra === null || row.mao_de_obra === undefined ? undefined : Number(row.mao_de_obra),
    createdAt: row.created_at as string,
    updatedAt: (row.updated_at as string) || undefined,
    deliveryTime: deliveryRaw,
  };
}

export async function getOrdensServico(): Promise<{
  success: boolean;
  ordens?: OrdemServico[];
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('ordens_servico')
      .select('*, quotes(quote_number, customer_name, obra, manufacturing_deadline, delivery_time, items)')
      .order('os_number', { ascending: false });

    if (error) throw error;

    return { success: true, ordens: (data ?? []).map(rowToOrdem) };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao buscar ordens de serviço';
    return { success: false, error: message };
  }
}

export async function getOrdemServicoPorQuote(quoteId: string): Promise<{
  success: boolean;
  ordem?: OrdemServico;
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('ordens_servico')
      .select('*')
      .eq('quote_id', quoteId)
      .order('os_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!data) return { success: true, ordem: undefined };

    return { success: true, ordem: rowToOrdem(data) };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao buscar OS';
    return { success: false, error: message };
  }
}

/** Todas as OS de um orçamento (um orçamento pode ter mais de uma, quando a OS é desmembrada). */
export async function getOrdensServicoDoQuote(quoteId: string): Promise<{
  success: boolean;
  ordens?: OrdemServico[];
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('ordens_servico')
      .select('*')
      .eq('quote_id', quoteId)
      .order('os_number', { ascending: true });
    if (error) throw error;
    return { success: true, ordens: (data ?? []).map(rowToOrdem) };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao buscar as OS do orçamento';
    return { success: false, error: message };
  }
}

export type OpcoesNovaOS = {
  /** Itens desta OS (desmembramento). Omitido/null = todos os itens do orçamento. */
  itens?: OsItem[] | null;
  operador?: string;
  maoDeObra?: number | null;
  notes?: string;
  status?: OrdemServico['status'];
};

export async function createOrdemServico(quoteId: string, opcoes: OpcoesNovaOS = {}): Promise<{
  success: boolean;
  ordem?: OrdemServico;
  error?: string;
}> {
  try {
    const supabase = await createClient();

    const payload: Record<string, unknown> = { quote_id: quoteId, status: opcoes.status ?? 'aberta' };
    if (opcoes.notes?.trim()) payload.notes = opcoes.notes.trim();
    if (opcoes.itens && opcoes.itens.length > 0) payload.custom_items = opcoes.itens;
    // Colunas novas (ver SQL da migração): só entram quando preenchidas.
    if (opcoes.operador?.trim()) payload.operador = opcoes.operador.trim();
    if (opcoes.maoDeObra !== undefined && opcoes.maoDeObra !== null) payload.mao_de_obra = opcoes.maoDeObra;

    const { data, error } = await supabase
      .from('ordens_servico')
      .insert(payload)
      .select()
      .single();

    if (error) {
      if (/operador|mao_de_obra/.test(error.message)) {
        throw new Error('O banco ainda não tem as colunas "operador" e "mao_de_obra" da OS. Rode o SQL da migração e tente de novo.');
      }
      throw error;
    }

    // O orçamento guarda o número da 1ª OS; as demais (desmembramento) não o substituem.
    const { data: q } = await supabase.from('quotes').select('os_number').eq('id', quoteId).maybeSingle();
    if (!q?.os_number) {
      await supabase.from('quotes').update({ os_number: data.os_number }).eq('id', quoteId);
    }

    revalidatePath('/os');
    revalidatePath('/quotes');
    return { success: true, ordem: rowToOrdem(data) };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao criar ordem de serviço';
    return { success: false, error: message };
  }
}

export async function updateOrdemServico(
  id: string,
  updateData: Partial<OrdemServico>
): Promise<{ success: boolean; ordem?: OrdemServico; error?: string }> {
  try {
    const supabase = await createClient();

    const payload: Record<string, unknown> = {};
    if (updateData.status !== undefined) payload.status = updateData.status;
    if (updateData.notes !== undefined) payload.notes = updateData.notes;
    if (updateData.quoteId !== undefined) payload.quote_id = updateData.quoteId;
    if ('customItems' in updateData) payload.custom_items = updateData.customItems ?? null;
    if ('operador' in updateData) payload.operador = updateData.operador?.trim() ? updateData.operador.trim() : null;
    if ('maoDeObra' in updateData) payload.mao_de_obra = updateData.maoDeObra ?? null;

    let { data, error } = await supabase
      .from('ordens_servico')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    // Antes do SQL da migração as colunas novas não existem: se não há nada para gravar nelas, salva o resto.
    if (error && /operador|mao_de_obra/.test(error.message) && payload.operador == null && payload.mao_de_obra == null) {
      delete payload.operador;
      delete payload.mao_de_obra;
      ({ data, error } = await supabase.from('ordens_servico').update(payload).eq('id', id).select().single());
    }

    if (error) {
      if (/operador|mao_de_obra/.test(error.message)) {
        throw new Error('O banco ainda não tem as colunas "operador" e "mao_de_obra" da OS. Rode o SQL da migração e tente de novo.');
      }
      throw error;
    }

    revalidatePath('/os');
    return { success: true, ordem: rowToOrdem(data) };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao atualizar ordem de serviço';
    return { success: false, error: message };
  }
}

export async function deleteOrdemServico(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    // Busca o quoteId para limpar os_number no orçamento
    const { data: os } = await supabase
      .from('ordens_servico')
      .select('quote_id')
      .eq('id', id)
      .single();

    if (os?.quote_id) {
      await supabase
        .from('quotes')
        .update({ os_number: null })
        .eq('id', os.quote_id);
    }

    const { error } = await supabase.from('ordens_servico').delete().eq('id', id);
    if (error) throw error;

    revalidatePath('/os');
    revalidatePath('/quotes');
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao excluir ordem de serviço';
    return { success: false, error: message };
  }
}

/**
 * Sugestão do valor da mão de obra da OS: soma, para cada coifa dos itens, o valor da tabela de mão de obra
 * (pelo modelo e pela medida, com o acréscimo da Ilha) × quantidade. Itens sem dados da coifa (não vieram da
 * Calculadora) não entram — o valor deles fica por conta do ajuste manual.
 */
export async function sugerirMaoDeObra(itens: Pick<QuoteItem, 'name' | 'quantity' | 'coifaParams'>[]): Promise<{
  success: boolean;
  valor?: number;
  semDados?: string[];
  error?: string;
}> {
  try {
    const ref = await getCalculatorReferenceData();
    if (!ref.success || !ref.data) throw new Error(ref.error ?? 'Não foi possível ler a tabela de mão de obra.');
    let valor = 0;
    const semDados: string[] = [];
    for (const it of itens) {
      const c = it.coifaParams;
      if (!c) { semDados.push(it.name); continue; }
      const mo = maoDeObraDaTabela(ref.data, c.modelo, c.width, c.height, c.tipoInstalacao);
      if (mo.base === null) { semDados.push(it.name); continue; }
      valor += mo.total * (it.quantity || 1);
    }
    return { success: true, valor, semDados };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao sugerir a mão de obra';
    return { success: false, error: message };
  }
}
