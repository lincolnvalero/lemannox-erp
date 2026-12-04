// Dados fixos do DESENHO de fabricação (furos, dobras, chapa e regras de
// oficina), informados pelo Levi/Adriano em 20/10/26. Ficam em
// parametros_globais (editáveis na Memória de Cálculos); os valores abaixo são
// os iniciais. Módulo puro: usado pelo 3D, pelos furos e pela planificação.

/** Diâmetro inicial da Tube na Calculadora (Levi, 04/12: deixou de ser fixo em 500; agora é livre, a partir de 400). */
export const TUBE_DIAMETRO_PADRAO = 400;

export type ParametrosDesenho = {
  // ── Furos ──
  /** Diâmetro dos 5 furos da botoeira (mm). */
  furoBotoeira: number;
  /** Distância entre os furos da botoeira, de centro a centro (mm) — e espaço (borda a borda) entre os botões. */
  espacoBotoeira: number;
  /** Diâmetro dos furos dos botões (mm) — churrasqueira usa 2 botões. */
  furoBotao: number;
  /** Diâmetro dos furos das lâmpadas (mm). */
  furoLampadaCozinha: number;
  furoLampadaChurrasqueira: number;
  /** Distância da lateral da coifa ao CENTRO do furo da 1ª (e da última) lâmpada — 200 mm para todas as coifas (Levi, 04/12). */
  lampDistanciaCentro: number;
  // ── Dobras e chapa ──
  /** A dobradeira "aumenta" 1mm a cada dobra: peça aberta = medida final − dobras × este valor. */
  acrescimoDobra: number;
  /** Espessura das chapas (mm): 22 = frente e laterais; 24 = costas, teto e carenagens (Línea, Piramidal e Tube). */
  espessura22: number;
  espessura24: number;
  /** Margem da borda da chapa e espaço entre peças no encaixe (mm). */
  margemChapa: number;
  espacoPecas: number;
  /** Largura da chapa (mm) — o comprimento é a "chapa padrão" (2000 ou 3000). */
  larguraChapa: number;
  // ── Regras de oficina da Box (do exemplo "Coifa Israel", 900 × 650 × 880) ──
  abaTopo: number;           // aba de cima de frente/costas/laterais (20)
  frenteRetorno: number;     // frente: trecho antes do painel de baixo (35)
  frentePainel: number;      // frente: painel de baixo, onde ficam as lâmpadas (90)
  frenteAba: number;         // frente: aba depois do painel (40)
  frenteBainha: number;      // frente: bainha final (10)
  frentePainelRecuo: number; // frente: o painel de baixo é mais estreito, recuo de cada lado (51)
  costaRetornoDesconto: number; // costas: retorno de baixo = profundidade (sem aba) − este valor (545), no mínimo `costaRetornoMin` (Levi, 02/11)
  costaAbaDivisao: number;      // costas em duas partes: aba de dobra em cima da parte de baixo (30 — Levi, 13/11)
  costaRetornoMin: number;      // costas: retorno de baixo mínimo (50)
  costaDegrau: number;       // costas: degrau (15)
  costaAba: number;          // costas: aba (45)
  costaBainha: number;       // costas: bainha final (10)
  costaDobraExtra: number;   // costas: outra dobra de 10, antes da bainha final (Levi, 22/10)
  costaRecuo: number;        // costas: recuo lateral da parte de baixo (30)
  lateralAba: number;        // aba lateral das laterais (20)
  tampaFolga: number;        // tampa = (L − x) × (P − x) (20)
  alivioLargura: number;     // recorte de canto (8,7)
  alivioAltura: number;      // recorte de canto (15)
  // ── Frisos (Levi, 29/10) ──
  piramidalBainha: number;   // Piramidal: bainha de baixo da frente/costa (15)
  frisoCentro: number;       // peça do friso: parte central (20)
  frisoAba: number;          // peça do friso: cada aba (10)
  frisoAbaParte: number;     // abas dos pedaços (frente e laterais) acima e abaixo do friso (20 — Levi, 01/11)
  // ── Línea, só o corpo (do exemplo "Coifa Línea Orlando", 900 × 650 × 150; Levi, 04/12) ──
  lineaBainhaFrente: number;   // bainha de baixo da frente (15)
  lineaBainhaCosta: number;    // bainha de baixo da costa (20, como no exemplo)
  lineaAbaTeto: number;        // aba depois da parte que vira o teto (20)
  lineaBainhaTopo: number;     // bainha final em cima (10)
  lineaFuroCarenagem: number;  // furos de aparafusar a carenagem (8)
  lineaEspacoFurosCarenagem: number; // entre os 3 furos da carenagem, de centro a centro (105)
  lineaFuroLogo: number;       // furos do logo (5,5)
  lineaEspacoFurosLogo: number;// entre os 2 furos do logo (68,5)
  lineaBandejaLargura: number; // tiras das bandejas dos filtros (50)
  lineaBandejaAba: number;     // abas das tiras (15)
  lineaLateralAba: number;     // abas das laterais da coifa (20)
  lineaTetoLateralAba: number; // aba das peças laterais do teto (20)
  // ── Tube (do exemplo "Coifa Tube Orlando", Ø450 × 915 depuradora; Levi, 04/12) ──
  tubeAba: number;             // aba de solda/emenda de cada lado (10)
  tubeBotoeiraY: number;       // 1º furo da botoeira, da borda de baixo (50)
  tubeBotoeiraDesloc: number;  // botoeira deslocada p/ a esquerda do centro da peça (10,6, como no DXF)
  tubeSlotLargura: number;     // slot da depuração (10)
  tubeSlotAltura: number;      // (25)
  tubeSlotPassoX: number;      // (15)
  tubeSlotPassoY: number;      // (30)
  tubeSlotColunas: number;     // (6)
  tubeSlotLinhas: number;      // (5 no DXF; o PDF desenha 6)
  tubeGradeMargemLado: number; // da lateral da peça até a grade (17,5)
  tubeGradeMargemTopo: number; // do topo da peça até a grade (30)
};

export const DESENHO_INICIAL: ParametrosDesenho = {
  furoBotoeira: 8.3, espacoBotoeira: 20, furoBotao: 19,
  furoLampadaCozinha: 56, furoLampadaChurrasqueira: 60,
  lampDistanciaCentro: 200,
  acrescimoDobra: 1, espessura22: 0.8, espessura24: 0.6,
  margemChapa: 5, espacoPecas: 5, larguraChapa: 1250,
  abaTopo: 20, frenteRetorno: 35, frentePainel: 90, frenteAba: 40, frenteBainha: 10, frentePainelRecuo: 51,
  costaRetornoDesconto: 545, costaRetornoMin: 50, costaAbaDivisao: 30, costaDegrau: 15, costaAba: 45, costaBainha: 10, costaDobraExtra: 10, costaRecuo: 30,
  lateralAba: 20, tampaFolga: 20, alivioLargura: 8.7, alivioAltura: 15,
  piramidalBainha: 15,
  frisoCentro: 20, frisoAba: 10, frisoAbaParte: 20,
  lineaBainhaFrente: 15, lineaBainhaCosta: 20, lineaAbaTeto: 20, lineaBainhaTopo: 10,
  lineaFuroCarenagem: 8, lineaEspacoFurosCarenagem: 105, lineaFuroLogo: 5.5, lineaEspacoFurosLogo: 68.5,
  lineaBandejaLargura: 50, lineaBandejaAba: 15, lineaLateralAba: 20, lineaTetoLateralAba: 20,
  tubeAba: 10, tubeBotoeiraY: 50, tubeBotoeiraDesloc: 10.6,
  tubeSlotLargura: 10, tubeSlotAltura: 25, tubeSlotPassoX: 15, tubeSlotPassoY: 30,
  tubeSlotColunas: 6, tubeSlotLinhas: 5, tubeGradeMargemLado: 17.5, tubeGradeMargemTopo: 30,
};

/** Chave em parametros_globais de cada campo. */
export const CHAVE_DESENHO: Record<keyof ParametrosDesenho, string> = {
  furoBotoeira: 'desenho_furo_botoeira', espacoBotoeira: 'desenho_espaco_botoeira', furoBotao: 'desenho_furo_botao',
  furoLampadaCozinha: 'desenho_furo_lampada_cozinha', furoLampadaChurrasqueira: 'desenho_furo_lampada_churrasqueira',
  lampDistanciaCentro: 'desenho_lamp_distancia_centro',
  acrescimoDobra: 'desenho_acrescimo_dobra', espessura22: 'desenho_espessura_22', espessura24: 'desenho_espessura_24',
  margemChapa: 'desenho_margem_chapa', espacoPecas: 'desenho_espaco_pecas', larguraChapa: 'desenho_largura_chapa',
  abaTopo: 'desenho_box_aba_topo', frenteRetorno: 'desenho_box_frente_retorno', frentePainel: 'desenho_box_frente_painel',
  frenteAba: 'desenho_box_frente_aba', frenteBainha: 'desenho_box_frente_bainha', frentePainelRecuo: 'desenho_box_frente_painel_recuo',
  costaRetornoDesconto: 'desenho_box_costa_retorno_desconto', costaRetornoMin: 'desenho_box_costa_retorno_min', costaAbaDivisao: 'desenho_box_costa_aba_divisao', costaDegrau: 'desenho_box_costa_degrau', costaAba: 'desenho_box_costa_aba',
  costaBainha: 'desenho_box_costa_bainha', costaDobraExtra: 'desenho_box_costa_dobra_extra', costaRecuo: 'desenho_box_costa_recuo',
  lateralAba: 'desenho_box_lateral_aba', tampaFolga: 'desenho_box_tampa_folga',
  alivioLargura: 'desenho_box_alivio_largura', alivioAltura: 'desenho_box_alivio_altura',
  piramidalBainha: 'desenho_piramidal_bainha',
  lineaBainhaFrente: 'desenho_linea_bainha_frente', lineaBainhaCosta: 'desenho_linea_bainha_costa',
  lineaAbaTeto: 'desenho_linea_aba_teto', lineaBainhaTopo: 'desenho_linea_bainha_topo',
  lineaFuroCarenagem: 'desenho_linea_furo_carenagem', lineaEspacoFurosCarenagem: 'desenho_linea_espaco_furos_carenagem',
  lineaFuroLogo: 'desenho_linea_furo_logo', lineaEspacoFurosLogo: 'desenho_linea_espaco_furos_logo',
  lineaBandejaLargura: 'desenho_linea_bandeja_largura', lineaBandejaAba: 'desenho_linea_bandeja_aba',
  lineaLateralAba: 'desenho_linea_lateral_aba', lineaTetoLateralAba: 'desenho_linea_teto_lateral_aba',
  tubeAba: 'desenho_tube_aba', tubeBotoeiraY: 'desenho_tube_botoeira_y', tubeBotoeiraDesloc: 'desenho_tube_botoeira_desloc',
  tubeSlotLargura: 'desenho_tube_slot_largura', tubeSlotAltura: 'desenho_tube_slot_altura',
  tubeSlotPassoX: 'desenho_tube_slot_passo_x', tubeSlotPassoY: 'desenho_tube_slot_passo_y',
  tubeSlotColunas: 'desenho_tube_slot_colunas', tubeSlotLinhas: 'desenho_tube_slot_linhas',
  tubeGradeMargemLado: 'desenho_tube_grade_margem_lado', tubeGradeMargemTopo: 'desenho_tube_grade_margem_topo',
  frisoCentro: 'desenho_friso_centro', frisoAba: 'desenho_friso_aba', frisoAbaParte: 'desenho_friso_aba_parte',
};

/** Lê os dados de desenho de parametros_globais; o que não existir (ou for inválido) usa o valor inicial. */
export function desenhoDefinido(parametros: Record<string, number | undefined> | undefined): ParametrosDesenho {
  const out = { ...DESENHO_INICIAL };
  if (!parametros) return out;
  (Object.keys(CHAVE_DESENHO) as (keyof ParametrosDesenho)[]).forEach((k) => {
    const v = Number(parametros[CHAVE_DESENHO[k]]);
    if (Number.isFinite(v) && v >= 0 && parametros[CHAVE_DESENHO[k]] !== undefined) out[k] = v;
  });
  return out;
}

/**
 * Centros (x, a partir do centro da coifa) das `n` lâmpadas numa fileira de largura `largura`. A 1ª e a última
 * ficam com o CENTRO do furo a `lampDistanciaCentro` (200 mm) da lateral — regra do Levi de 04/12, para todas as
 * coifas; as demais, a distâncias iguais entre si.
 */
export function posicoesLampadasX(n: number, largura: number, p: ParametrosDesenho, _diametro?: number): number[] {
  if (n <= 0) return [];
  if (n === 1) return [0];
  const d = Math.min(p.lampDistanciaCentro, largura / 2);
  const x0 = -largura / 2 + d;
  const x1 = largura / 2 - d;
  return Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1));
}

export const diametroFuroLampada = (aplicacao: 'Cozinha' | 'Churrasqueira' | undefined, p: ParametrosDesenho) =>
  aplicacao === 'Churrasqueira' ? p.furoLampadaChurrasqueira : p.furoLampadaCozinha;
