'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, FileText, Pencil, ChevronDown, ChevronUp, RefreshCw, Split } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/utils';
import type { Quote, OrdemServico, OsItem, QuoteItem } from '@/lib/types';
import { OsPreview } from '@/components/dashboard/os-preview';

type Props = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  quote: Quote | null;
  onSuccess?: (osNumber: number) => void;
};

const paraOsItem = (i: QuoteItem): OsItem => ({
  name: i.name, material: i.material, measurement: i.measurement, quantity: i.quantity, notes: i.notes,
});
const chaveItem = (i: Pick<OsItem, 'name' | 'measurement' | 'material' | 'quantity'>) =>
  `${i.name}|${i.measurement}|${i.material}|${i.quantity}`;

/** Itens que a OS cobre: os próprios (desmembrada) ou todos os do orçamento. */
const itensDaOs = (os: OrdemServico, quote: Quote): OsItem[] =>
  os.customItems && os.customItems.length > 0 ? os.customItems : quote.items.map(paraOsItem);

export function OsEditor({ open, onOpenChange, quote, onSuccess }: Props) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(false);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('aberta');
  const [operador, setOperador] = useState('');
  const [maoDeObra, setMaoDeObra] = useState('');
  const [maoDeObraManual, setMaoDeObraManual] = useState(false);
  const [sugestao, setSugestao] = useState<{ valor: number; semDados: string[] } | null>(null);
  const [selecionados, setSelecionados] = useState<Set<number>>(new Set());
  // Todas as OS do orçamento (a OS pode ser desmembrada) e a que está sendo vista.
  const [ordens, setOrdens] = useState<OrdemServico[]>([]);
  const [osAtualId, setOsAtualId] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editStatus, setEditStatus] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editOperador, setEditOperador] = useState('');
  const [editMaoDeObra, setEditMaoDeObra] = useState('');
  const [saving, setSaving] = useState(false);

  const carregarOrdens = useCallback(async (manterId?: string) => {
    if (!quote?.id) return;
    const { getOrdensServicoDoQuote } = await import('@/app/(dashboard)/os/actions');
    const r = await getOrdensServicoDoQuote(quote.id);
    if (r.success && r.ordens) {
      setOrdens(r.ordens);
      setOsAtualId((atual) => manterId ?? (atual && r.ordens!.some(o => o.id === atual) ? atual : r.ordens![0]?.id ?? null));
    }
  }, [quote?.id]);

  // Se o quote já tem OS, busca todas ao montar
  useEffect(() => {
    if (!quote?.id || !quote.osNumber) return;
    setCheckingExisting(true);
    carregarOrdens().finally(() => setCheckingExisting(false));
  }, [quote?.id, quote?.osNumber, carregarOrdens]);

  const osAtual = ordens.find(o => o.id === osAtualId) ?? null;

  useEffect(() => {
    if (!osAtual) return;
    setEditStatus(osAtual.status);
    setEditNotes(osAtual.notes ?? '');
    setEditOperador(osAtual.operador ?? '');
    setEditMaoDeObra(osAtual.maoDeObra !== undefined ? String(osAtual.maoDeObra) : '');
  }, [osAtual]);

  // Itens ainda sem OS própria: é o que vem marcado ao desmembrar.
  const itensLivres = useMemo(() => {
    if (!quote) return new Set<number>();
    const cobertos = new Set<string>();
    ordens.forEach(o => itensDaOs(o, quote).forEach(i => cobertos.add(chaveItem(i))));
    const livres = new Set<number>();
    quote.items.forEach((it, idx) => { if (!cobertos.has(chaveItem(paraOsItem(it)))) livres.add(idx); });
    return livres;
  }, [ordens, quote]);

  const iniciarCriacao = useCallback(() => {
    if (!quote) return;
    // Primeira OS: tudo marcado. Desmembrando: só o que ainda não está em nenhuma OS.
    setSelecionados(ordens.length === 0 ? new Set(quote.items.map((_, i) => i)) : new Set(itensLivres));
    setOperador(''); setMaoDeObra(''); setMaoDeObraManual(false); setNotes(''); setStatus('aberta');
    setCriando(true);
  }, [quote, ordens.length, itensLivres]);

  // Sem OS ainda: abre o formulário com todos os itens marcados (uma vez só — depois a escolha é do usuário).
  const [marcacaoInicial, setMarcacaoInicial] = useState(false);
  useEffect(() => {
    if (quote && !checkingExisting && ordens.length === 0 && !marcacaoInicial && !criando) {
      setSelecionados(new Set(quote.items.map((_, i) => i)));
      setMarcacaoInicial(true);
    }
  }, [quote, checkingExisting, ordens.length, marcacaoInicial, criando]);

  // Mão de obra sugerida (tabela) para os itens marcados — enquanto o campo não foi ajustado à mão.
  const marcados = useMemo(() => (quote ? quote.items.filter((_, i) => selecionados.has(i)) : []), [quote, selecionados]);
  useEffect(() => {
    if (marcados.length === 0) { setSugestao(null); return; }
    let cancelado = false;
    import('@/app/(dashboard)/os/actions').then(({ sugerirMaoDeObra }) => {
      sugerirMaoDeObra(marcados).then((r) => {
        if (cancelado || !r.success) return;
        setSugestao({ valor: r.valor ?? 0, semDados: r.semDados ?? [] });
        if (!maoDeObraManual) setMaoDeObra(String(r.valor ?? 0));
      });
    });
    return () => { cancelado = true; };
  }, [marcados, maoDeObraManual]);

  if (!quote) return null;

  const todosMarcados = selecionados.size === quote.items.length;
  const numeroOuNulo = (t: string) => (t.trim() === '' ? null : Number(t.replace(',', '.')));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selecionados.size === 0) {
      toast({ variant: 'destructive', title: 'Marque ao menos um item para a OS' });
      return;
    }
    const mo = numeroOuNulo(maoDeObra);
    if (mo !== null && !Number.isFinite(mo)) {
      toast({ variant: 'destructive', title: 'Valor da mão de obra inválido' });
      return;
    }
    setLoading(true);
    try {
      const { createOrdemServico } = await import('@/app/(dashboard)/os/actions');
      // Todos os itens e nenhuma OS ainda: OS "inteira" (acompanha o orçamento). Senão, só os marcados.
      const itens = todosMarcados && ordens.length === 0 ? null : marcados.map(paraOsItem);
      const result = await createOrdemServico(quote.id, {
        itens, operador, maoDeObra: mo, notes, status: status as OrdemServico['status'],
      });
      if (result.success && result.ordem) {
        toast({ title: 'OS criada com sucesso!', description: `OS #${result.ordem.osNumber} gerada.` });
        onSuccess?.(result.ordem.osNumber);
        setCriando(false);
        await carregarOrdens(result.ordem.id);
        onOpenChange?.(false);
      } else {
        toast({ variant: 'destructive', title: 'Erro ao criar OS', description: result.error });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro inesperado';
      toast({ variant: 'destructive', title: 'Erro', description: message });
    }
    setLoading(false);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!osAtual) return;
    const mo = numeroOuNulo(editMaoDeObra);
    if (mo !== null && !Number.isFinite(mo)) {
      toast({ variant: 'destructive', title: 'Valor da mão de obra inválido' });
      return;
    }
    setSaving(true);
    try {
      const { updateOrdemServico } = await import('@/app/(dashboard)/os/actions');
      const result = await updateOrdemServico(osAtual.id, {
        status: editStatus as OrdemServico['status'], notes: editNotes,
        operador: editOperador, maoDeObra: mo === null ? undefined : mo,
      });
      if (result.success) {
        toast({ title: 'OS atualizada!' });
        await carregarOrdens(osAtual.id);
        setShowEditForm(false);
      } else {
        toast({ variant: 'destructive', title: 'Erro', description: result.error });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro inesperado';
      toast({ variant: 'destructive', title: 'Erro', description: message });
    }
    setSaving(false);
  };

  // Atualiza a OS com os itens atuais do orçamento (reseta customItems) — só faz sentido para a OS "inteira".
  const handleSyncFromQuote = async () => {
    if (!osAtual) return;
    setSaving(true);
    try {
      const { updateOrdemServico } = await import('@/app/(dashboard)/os/actions');
      const result = await updateOrdemServico(osAtual.id, { customItems: null });
      if (result.success) {
        toast({ title: 'OS atualizada com os itens do orçamento!' });
        await carregarOrdens(osAtual.id);
      } else {
        toast({ variant: 'destructive', title: 'Erro', description: result.error });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro inesperado';
      toast({ variant: 'destructive', title: 'Erro', description: message });
    }
    setSaving(false);
  };

  const createFormFields = (
    <>
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <Label>Itens desta OS</Label>
          {quote.items.length > 1 && (
            <button
              type="button"
              className="text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setSelecionados(todosMarcados ? new Set() : new Set(quote.items.map((_, i) => i)))}
            >
              {todosMarcados ? 'Desmarcar todos' : 'Marcar todos'}
            </button>
          )}
        </div>
        <div className="rounded-md border border-border divide-y max-h-52 overflow-y-auto">
          {quote.items.map((item, i) => {
            const jaTemOs = ordens.length > 0 && !itensLivres.has(i);
            return (
              <label key={i} className="flex items-start gap-2 p-2 text-sm cursor-pointer">
                <Checkbox
                  checked={selecionados.has(i)}
                  onCheckedChange={(v) => setSelecionados((prev) => { const n = new Set(prev); if (v === true) n.add(i); else n.delete(i); return n; })}
                  className="mt-0.5"
                />
                <span className="flex-1">
                  {item.quantity}x {item.name} {item.measurement} <span className="text-muted-foreground">({item.material})</span>
                  {jaTemOs && <span className="ml-2 text-[11px] text-amber-600">já está em outra OS</span>}
                </span>
              </label>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          Para desmembrar (ex.: uma OS para o grill e outra para a coifa), marque só os itens desta OS e gere as outras em seguida.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="os-operador">Operador</Label>
          <Input id="os-operador" placeholder="Nome do operador" value={operador} onChange={e => setOperador(e.target.value)} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="os-mo">Mão de obra (R$)</Label>
          <Input
            id="os-mo" inputMode="decimal" placeholder="0,00" value={maoDeObra}
            onChange={e => { setMaoDeObra(e.target.value); setMaoDeObraManual(true); }}
          />
        </div>
      </div>
      {sugestao && (
        <p className="text-xs text-muted-foreground -mt-2">
          Tabela de mão de obra: <strong>{formatCurrency(sugestao.valor)}</strong>
          {maoDeObraManual && (
            <button type="button" className="ml-2 underline" onClick={() => { setMaoDeObraManual(false); setMaoDeObra(String(sugestao.valor)); }}>usar o da tabela</button>
          )}
          {sugestao.semDados.length > 0 && <span className="text-amber-600"> — sem dados para calcular: {sugestao.semDados.join(', ')} (informe à mão)</span>}
        </p>
      )}
      <div className="grid gap-2">
        <Label>Status Inicial</Label>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="aberta">Aberta</SelectItem>
            <SelectItem value="em_andamento">Em andamento</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="os-notes">Observações</Label>
        <Textarea
          id="os-notes"
          placeholder="Instruções especiais, materiais, prioridades..."
          value={notes}
          onChange={e => setNotes(e.target.value)}
          rows={3}
        />
      </div>
    </>
  );

  const editFormFields = (
    <form onSubmit={handleUpdate} className="grid gap-3 pt-3">
      <div className="grid grid-cols-3 gap-3">
        <div className="grid gap-1.5">
          <Label className="text-xs">Status</Label>
          <Select value={editStatus} onValueChange={setEditStatus}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="aberta">Aberta</SelectItem>
              <SelectItem value="em_andamento">Em andamento</SelectItem>
              <SelectItem value="concluida">Concluída</SelectItem>
              <SelectItem value="cancelada">Cancelada</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label className="text-xs">Operador</Label>
          <Input className="h-8 text-xs" value={editOperador} onChange={e => setEditOperador(e.target.value)} placeholder="Nome" />
        </div>
        <div className="grid gap-1.5">
          <Label className="text-xs">Mão de obra (R$)</Label>
          <Input className="h-8 text-xs" inputMode="decimal" value={editMaoDeObra} onChange={e => setEditMaoDeObra(e.target.value)} placeholder="0,00" />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs">Observações</Label>
        <Textarea
          value={editNotes}
          onChange={e => setEditNotes(e.target.value)}
          rows={3}
          className="text-sm"
          placeholder="Instruções especiais..."
        />
      </div>
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={() => setShowEditForm(false)}>Cancelar</Button>
        <Button type="submit" size="sm" disabled={saving}>
          {saving && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
          Salvar
        </Button>
      </div>
    </form>
  );

  const formularioCriacao = (
    <form onSubmit={handleSubmit} className="grid gap-4">
      {createFormFields}
      <div className="flex justify-end gap-2">
        {ordens.length > 0 && <Button type="button" variant="outline" onClick={() => setCriando(false)}>Voltar</Button>}
        <Button type="submit" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Gerar OS
        </Button>
      </div>
    </form>
  );

  // Já tem OS: mostra a(s) OS, preview e opção de editar / desmembrar
  if (osAtual && !criando) {
    const inteira = !osAtual.customItems || osAtual.customItems.length === 0;
    return (
      <div>
        {ordens.length > 1 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {ordens.map(o => (
              <Button key={o.id} type="button" size="sm" variant={o.id === osAtual.id ? 'default' : 'outline'} onClick={() => setOsAtualId(o.id)}>
                OS #{String(o.osNumber).padStart(4, '0')}
              </Button>
            ))}
          </div>
        )}
        <OsPreview os={osAtual} quote={quote} />
        <div className="mt-4 border rounded-lg p-4 bg-muted/30 space-y-3">
          {inteira && (
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <p className="text-sm font-medium">Atualizar OS com este orçamento</p>
                <p className="text-xs text-muted-foreground">Substitui os itens da OS pelos itens atuais do orçamento, mantendo o número da OS.</p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={handleSyncFromQuote} disabled={saving} className="shrink-0">
                {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
                Atualizar OS
              </Button>
            </div>
          )}
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <div>
              <p className="text-sm font-medium">Desmembrar a OS</p>
              <p className="text-xs text-muted-foreground">
                Gera outra OS só com parte dos itens do orçamento (ex.: uma para o grill e outra para a coifa).
                {itensLivres.size === 0 && ' Todos os itens já estão em alguma OS — marque os que quiser repetir.'}
              </p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={iniciarCriacao} className="shrink-0">
              <Split className="mr-1.5 h-3.5 w-3.5" />
              Gerar outra OS
            </Button>
          </div>
          <button
            onClick={() => setShowEditForm(v => !v)}
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
            Editar status / operador / mão de obra / observações
            {showEditForm ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          {showEditForm && editFormFields}
        </div>
      </div>
    );
  }

  // Carregando verificação
  if (checkingExisting) {
    return (
      <div className="flex items-center justify-center py-8 gap-2 text-muted-foreground text-sm">
        <Loader2 className="h-4 w-4 animate-spin" />
        Carregando OS...
      </div>
    );
  }

  // Modo inline (sem prop open) — mostrar formulário de criação
  if (open === undefined) {
    return (
      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {ordens.length > 0 ? 'Gerar outra Ordem de Serviço' : 'Gerar Ordem de Serviço'}
          </CardTitle>
          <CardDescription>Orçamento #{quote.quoteNumber} — {quote.customerName}</CardDescription>
        </CardHeader>
        <CardContent>{formularioCriacao}</CardContent>
      </Card>
    );
  }

  // Modo dialog
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Gerar Ordem de Serviço
            </DialogTitle>
            <DialogDescription>
              Orçamento #{quote.quoteNumber} — {quote.customerName}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {createFormFields}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange?.(false)}>Cancelar</Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Gerar OS
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
