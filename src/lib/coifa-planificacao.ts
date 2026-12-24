// Planificação (peças abertas) da coifa Box e Piramidal, encaixe nas chapas e DXF.
//
// Regras tiradas do exemplo "Coifa Israel" (DXF + PDF do Adriano) e das
// respostas do Levi em 20/10/26; a Piramidal, do desenho "Coifas Paulo New G"
// (02/11). Línea e Tube precisam de um exemplo de cada. Tudo em mm; módulo puro.
//
// Convenção das peças abertas: origem no canto inferior esquerdo, y para cima
// (como no CAD). Internamente as medidas "de cima para baixo" (yTopo) são
// convertidas na hora de montar o contorno.

import { diametroFuroLampada, type ParametrosDesenho } from './coifa-desenho';
import { FURO_PADRAO, type PosicaoComando } from './coifa-furos';

export type Ponto = [number, number];

export interface FuroPeca { x: number; y: number; d: number }
export interface Peca {
  id: string;
  nome: string;
  /** 22 = frente e laterais (0,8mm); 24 = costas, teto e carenagens (0,6mm). */
  bitola: 22 | 24;
  /** Tamanho da peça aberta (caixa que a contém). */
  w: number;
  h: number;
  /** Contorno fechado (último ponto = primeiro). */
  contorno: Ponto[];
  furos: FuroPeca[];
  /** Linhas de dobra: [x1, y1, x2, y2]. */
  dobras: [number, number, number, number][];
  /** Recortes retangulares (ex.: slots da depuração): canto inferior esquerdo + tamanho. */
  recortes?: { x: number; y: number; w: number; h: number }[];
}

export interface EntradaPlanificacao {
  /** Modelo a planificar (padrão Box). */
  modelo?: 'Box' | 'Piramidal' | 'Linea' | 'Tube';
  /** Línea: medidas da carenagem (largura e profundidade definem o recorte do teto); a carenagem em si não entra no desenho. */
  carenagemWidth?: number;
  carenagemDepth?: number;
  /** Línea: com os 2 furos do logo (nem toda Línea leva). */
  logo?: boolean;
  /** Filtro e tipo do filtro inercial (Levi, 13/11): informados, mas por ora não mudam as peças (Levi, 17/11) — o DXF do reto, se mudar algo, virá depois. */
  filtro?: 'nenhum' | 'aluminio' | 'inercial_430' | 'inercial_304';
  tipoFiltroInercial?: 'inclinado' | 'reto';
  /** Línea e Tube: exaustora ou depuradora. */
  funcao?: 'exaustora' | 'depuradora';
  /** Piramidal: teto (topo do tronco) e altura do painel vertical da frente. */
  tetoWidth?: number;
  tetoDepth?: number;
  alturaPainel?: number;
  width: number;   // L (frente)
  depth: number;   // P
  height: number;  // A
  mount: 'Parede' | 'Ilha';
  aplicacao: 'Cozinha' | 'Churrasqueira';
  qtdLampadas: number;
  posicaoLampadas?: 'frente' | 'parede';
  qtdBotoes: number;
  tipoControle: 'botoes' | 'botoeira';
  posicaoComando?: PosicaoComando;
  /** Frisos (Levi, 29/10): cada linha vira uma peça própria e parte a frente em pedaços. */
  frisoFrente?: boolean;
  frisoLD?: boolean;
  frisoLE?: boolean;
  frisoLinhas?: number;
  /** Distância (acabada) da base do corpo da frente ao 1º friso, e entre frisos — borda a borda (mm). */
  frisoDistBase?: number;
  frisoDistEntre?: number;
}

export const FRISO_DIST_BASE_PADRAO = 200;
export const FRISO_DIST_ENTRE_PADRAO = 200;

export interface ResultadoPecas { pecas: Peca[]; avisos: string[] }

const arred = (v: number) => Math.round(v * 100) / 100;

/** Divide as lâmpadas entre frente e fundo, como no desenho 3D. */
function repartirLampadas(e: EntradaPlanificacao): { frente: number; fundo: number } {
  const n = Math.max(0, Math.round(e.qtdLampadas));
  if (e.mount === 'Ilha') { const f = Math.ceil(n / 2); return { frente: f, fundo: n - f }; }
  return e.posicaoLampadas === 'parede' ? { frente: 0, fundo: n } : { frente: n, fundo: 0 };
}

/** Lâmpadas numa faixa [x0, x1] da peça aberta: o centro do furo da 1ª/última fica a `lampDistanciaCentro` da lateral da coifa (x0 e x1). */
function lampadasNaFaixa(n: number, x0: number, x1: number, _larguraCoifa: number, _diametro: number, p: ParametrosDesenho): number[] {
  if (n <= 0) return [];
  if (n === 1) return [(x0 + x1) / 2];
  const d = Math.min(p.lampDistanciaCentro, (x1 - x0) / 2);
  const a = x0 + d, b = x1 - d;
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
}

export function planificarBox(e: EntradaPlanificacao, p: ParametrosDesenho): ResultadoPecas {
  const avisos: string[] = [];
  const L = e.width, P = e.depth, A = e.height;
  const a = p.acrescimoDobra;
  const lamp = repartirLampadas(e);
  const dL = diametroFuroLampada(e.aplicacao, p);
  const toY = (h: number, yTopo: number) => arred(h - yTopo);
  const nBot = Math.max(0, Math.round(e.qtdBotoes));

  // ── FRENTE (22): 2 dobras laterais → L − 2·acréscimo. ─────────────────────
  // Sem friso é uma peça só. Com friso (Levi, 29/10) cada linha de friso é uma
  // peça (aba 10 + centro 20 + aba 10) e a frente se parte em pedaços: BAIXO
  // (com o painel das lâmpadas), MEIO(s) e CIMA (o que sobra). Cada pedaço
  // aberto = medida acabada − 2 dobras; cada friso soma 2 dobras ao corpo.
  const frentes: Peca[] = [];
  {
    const W = arred(L - 2 * a);
    const corpo = A - 2 * a;
    const r = p.frentePainelRecuo, aw = p.alivioLargura, ah = p.alivioAltura;
    const dBase = e.frisoDistBase ?? FRISO_DIST_BASE_PADRAO;
    const dEntre = e.frisoDistEntre ?? FRISO_DIST_ENTRE_PADRAO;
    let nFris = e.frisoFrente ? Math.max(1, Math.min(3, Math.round(e.frisoLinhas ?? 1))) : 0;
    let planoFriso: { baixo: number; meios: number[]; cima: number } | null = null;
    if (nFris > 0) {
      const baixo = arred(dBase - 2 * a), meio = arred(dEntre - 2 * a);
      const meios = Array.from({ length: nFris - 1 }, () => meio);
      const cima = arred(corpo - 2 * nFris * a - nFris * p.frisoCentro - baixo - meio * (nFris - 1));
      if (baixo > 0 && meio > 0 && cima > 0) planoFriso = { baixo, meios, cima };
      else {
        avisos.push(`Friso: as distâncias (${dBase} mm da base, ${dEntre} mm entre frisos) não cabem na altura de ${A} mm — frisos fora do desenho.`);
        nFris = 0;
      }
    }

    // Pedaço de baixo: aba de cima + corpo + retorno + painel (lâmpadas) + aba + bainha.
    const pedacoBaixo = (id: string, nome: string, abaCima: number, corpoAberto: number): Peca => {
      const yRet = abaCima + corpoAberto;           // fim do corpo
      const yPainel = yRet + p.frenteRetorno;       // início do painel de baixo
      const yAba = yPainel + p.frentePainel;
      const yBainha = yAba + p.frenteAba;
      const H = arred(yBainha + p.frenteBainha);
      const contorno: Ponto[] = [
        [0, 0], [W, 0], [W, yPainel], [W - aw, yPainel + ah], [W - r + aw, yPainel + ah], [W - r, yPainel],
        [W - r, H], [r, H], [r, yPainel], [r - aw, yPainel + ah], [aw, yPainel + ah], [0, yPainel], [0, 0],
      ].map(([x, y]) => [arred(x), toY(H, y)] as Ponto);

      const furos: FuroPeca[] = [];
      // Lâmpadas da frente: no painel de baixo, medidas a partir da lateral da coifa.
      const yLamp = toY(H, yPainel + p.frentePainel / 2);
      lampadasNaFaixa(lamp.frente, 0, W, L, dL, p).forEach((x) => furos.push({ x: arred(x), y: yLamp, d: dL }));
      // Botões/botoeira.
      if (nBot > 0) {
        const [lado, alinh] = (e.posicaoComando ?? 'frente-centro').split('-') as ['frente' | 'embaixo', 'esquerda' | 'centro' | 'direita'];
        const dia = e.tipoControle === 'botoeira' ? p.furoBotoeira : p.furoBotao;
        const nF = e.tipoControle === 'botoeira' ? FURO_PADRAO.botoesPorBotoeira : nBot;
        const passo = e.tipoControle === 'botoeira' ? p.espacoBotoeira : dia + p.espacoBotoeira; // botoeira: centro a centro
        const total = (nF - 1) * passo;
        const margem = 80;
        const cx = alinh === 'esquerda' ? margem + total / 2 : alinh === 'direita' ? W - margem - total / 2 : W / 2;
        // Frente: no corpo, 45mm acima da dobra de baixo. Embaixo: no segmento de 35mm (retorno), acima das
        // lâmpadas — não ao lado delas (Levi, 02/11).
        const yCmd = lado === 'frente' ? toY(H, yRet - 45) : toY(H, yRet + p.frenteRetorno / 2);
        for (let i = 0; i < nF; i++) furos.push({ x: arred(cx - total / 2 + i * passo), y: yCmd, d: dia });
      }

      const dobras: Peca['dobras'] = [abaCima, yRet, yPainel].map((y) => [0, toY(H, y), W, toY(H, y)] as [number, number, number, number]);
      [yAba, yBainha].forEach((y) => dobras.push([r, toY(H, y), W - r, toY(H, y)]));
      todosFurosDentro(nome, contorno, furos, avisos);
      return { id, nome, bitola: 22, w: W, h: H, contorno, furos, dobras };
    };

    // Faixa lisa (pedaço do meio/de cima e o friso): aba + corpo + aba, 2 dobras.
    const faixaLisa = (id: string, nome: string, abaCima: number, corpoAberto: number, abaBaixo: number): Peca => {
      const H = arred(abaCima + corpoAberto + abaBaixo);
      return {
        id, nome, bitola: 22, w: W, h: H,
        contorno: [[0, 0], [W, 0], [W, H], [0, H], [0, 0]],
        furos: [],
        dobras: [abaCima, abaCima + corpoAberto].map((y) => [0, toY(H, y), W, toY(H, y)] as [number, number, number, number]),
      };
    };

    if (!planoFriso) {
      frentes.push(pedacoBaixo('FRENTE', 'FRENTE', p.abaTopo, corpo));
    } else {
      // De baixo para cima, como na montagem: BAIXO, friso 1, MEIO 1, friso 2, ..., CIMA.
      frentes.push(pedacoBaixo('FRENTE_BAIXO', 'FRENTE BAIXO', p.frisoAbaParte, planoFriso.baixo));
      for (let i = 0; i < nFris; i++) {
        frentes.push(faixaLisa(`FRISO_${i + 1}`, `FRISO ${i + 1}`, p.frisoAba, p.frisoCentro, p.frisoAba));
        if (i < nFris - 1) {
          const n = nFris > 2 ? ` ${i + 1}` : '';
          frentes.push(faixaLisa(`FRENTE_MEIO${i + 1}`, `FRENTE MEIO${n}`, p.frisoAbaParte, planoFriso.meios[i], p.frisoAbaParte));
        }
      }
      frentes.push(faixaLisa('FRENTE_CIMA', 'FRENTE CIMA', p.abaTopo, planoFriso.cima, p.frisoAbaParte));
    }
  }

  // ── COSTA (Levi, 13/11): em duas partes. ─────────────────────────────────
  // CIMA (chapa 24): altura total − 2 dobras, com a aba de 20 em cima. BAIXO (chapa 22): como era
  // (retorno = profundidade − 545, mín. 50, degrau, aba e bainhas), com +30 de aba para dobra em cima.
  const costas: Peca[] = [];
  {
    const W = arred(L - 2 * a);
    const corpo = A - 2 * a;
    {
      const H = arred(p.abaTopo + corpo);
      costas.push({
        id: 'COSTA_CIMA', nome: 'COSTA CIMA', bitola: 24, w: W, h: H,
        contorno: [[0, 0], [W, 0], [W, H], [0, H], [0, 0]], furos: [],
        dobras: [[0, toY(H, p.abaTopo), W, toY(H, p.abaTopo)]],
      });
    }
    // Retorno de baixo: profundidade − 545, no mínimo 50 (Levi, 02/11) — antes era fixo em 100.
    const retorno = Math.max(p.costaRetornoMin, arred(P - p.costaRetornoDesconto));
    const yRet = p.costaAbaDivisao;                  // fim da aba de 30 (1ª dobra)
    const yEsc = yRet + retorno + p.costaDegrau;
    const yFim = yEsc + p.costaAba + p.costaDobraExtra + p.costaBainha;
    const H = arred(yFim);
    const c = p.costaRecuo;
    const contorno: Ponto[] = [
      [0, 0], [W, 0], [W, yEsc], [W - c, yEsc], [W - c, yFim], [c, yFim], [c, yEsc], [0, yEsc], [0, 0],
    ].map(([x, y]) => [arred(x), toY(H, y)] as Ponto);
    const furos: FuroPeca[] = [];
    // Lâmpadas do fundo (Ilha ou "junto à parede"): no retorno de baixo.
    const yLamp = toY(H, yRet + retorno / 2);
    lampadasNaFaixa(lamp.fundo, 0, W, L, dL, p).forEach((x) => furos.push({ x: arred(x), y: yLamp, d: dL }));
    const dobras: Peca['dobras'] = [yRet, yRet + retorno, yRet + retorno + p.costaDegrau + p.costaAba, yRet + retorno + p.costaDegrau + p.costaAba + p.costaDobraExtra]
      .map((y, i) => (i >= 2 ? [c, toY(H, y), W - c, toY(H, y)] : [0, toY(H, y), W, toY(H, y)]) as [number, number, number, number]);
    if (furos.length && dL > retorno) avisos.push(`Costa: o furo da lâmpada (Ø${dL}) é maior que o retorno de baixo (${retorno} mm) — o furo invade as dobras.`);
    todosFurosDentro('Costa baixo', contorno, furos, avisos);
    costas.push({ id: 'COSTA_BAIXO', nome: 'COSTA BAIXO', bitola: 22, w: W, h: H, contorno, furos, dobras });
  }

  // ── LATERAIS (22): 1 dobra → P − acréscimo; aba lateral de 20 e aba de cima. ─
  // Frisos da lateral coincidem com os da frente (Levi, 01/11): mesma quantidade e
  // mesmas distâncias. A parte de baixo só tem 1 dobra (a de cima), então o corpo
  // aberto dela é medida acabada − 1 dobra (199 para 200), não − 2.
  const lateral = (lado: 'ESQ' | 'DIR'): Peca[] => {
    const Wb = arred(P - a);
    const Wt = arred(Wb + p.lateralAba);
    // Chapa cortada com o PVC para cima (Levi, 13/11): a lateral direita tem a aba lateral à direita e a
    // esquerda, ao contrário (à esquerda).
    const espelha = (x: number) => arred(lado === 'DIR' ? x : Wt - x);
    const xb = lado === 'DIR' ? Wb : Wt - Wb;
    const sufixo = lado === 'ESQ' ? 'ESQ' : 'DIR';
    // Pedaço: aba de cima (só na largura do corpo) + corpo + aba de baixo; a aba lateral vai da aba de cima até o fim.
    const pedaco = (id: string, nome: string, abaCima: number, corpoAberto: number, abaBaixo: number): Peca => {
      const H = arred(abaCima + corpoAberto + abaBaixo);
      // Aba lateral entre as duas abas horizontais: onde há dobra embaixo (pedaços de cima e do meio), o contorno
      // também estreita embaixo — dobra dos dois lados (Levi, 13/11). O pedaço de baixo só tem a dobra de cima.
      const base: Ponto[] = abaBaixo > 0
        ? [[0, 0], [Wb, 0], [Wb, abaCima], [Wt, abaCima], [Wt, H - abaBaixo], [Wb, H - abaBaixo], [Wb, H], [0, H], [0, 0]]
        : [[0, 0], [Wb, 0], [Wb, abaCima], [Wt, abaCima], [Wt, H], [0, H], [0, 0]];
      const dobras: Peca['dobras'] = [];
      if (abaCima > 0) dobras.push([Math.min(espelha(0), espelha(Wb)), toY(H, abaCima), Math.max(espelha(0), espelha(Wb)), toY(H, abaCima)]);
      if (abaBaixo > 0) dobras.push([Math.min(espelha(0), espelha(Wb)), toY(H, abaCima + corpoAberto), Math.max(espelha(0), espelha(Wb)), toY(H, abaCima + corpoAberto)]);
      dobras.push([xb, abaBaixo > 0 ? abaBaixo : 0, xb, toY(H, abaCima)]);
      return { id: `${id}_${sufixo}`, nome: `${nome} ${sufixo}`, bitola: 22, w: Wt, h: H, contorno: base.map(([x, y]) => [espelha(x), toY(H, y)] as Ponto), furos: [], dobras };
    };
    const friso = (n: number): Peca => {
      const H = arred(p.frisoAba * 2 + p.frisoCentro);
      return {
        id: `LAT_FRISO${n}_${sufixo}`, nome: `LAT. FRISO ${n} ${sufixo}`, bitola: 22, w: Wb, h: H,
        contorno: [[0, 0], [Wb, 0], [Wb, H], [0, H], [0, 0]], furos: [],
        dobras: [p.frisoAba, p.frisoAba + p.frisoCentro].map((y) => [0, toY(H, y), Wb, toY(H, y)] as [number, number, number, number]),
      };
    };

    const comFriso = lado === 'ESQ' ? e.frisoLE : e.frisoLD;
    const nFris = comFriso ? Math.max(1, Math.min(3, Math.round(e.frisoLinhas ?? 1))) : 0;
    const dBase = e.frisoDistBase ?? FRISO_DIST_BASE_PADRAO;
    const dEntre = e.frisoDistEntre ?? FRISO_DIST_ENTRE_PADRAO;
    const corpo = A - a;
    if (nFris > 0) {
      const baixo = arred(dBase - a), meio = arred(dEntre - 2 * a);
      const cima = arred(corpo - 2 * nFris * a - nFris * p.frisoCentro - baixo - meio * (nFris - 1));
      if (baixo > 0 && meio > 0 && cima > 0) {
        const partes: Peca[] = [pedaco('LAT_BAIXO', 'LAT. BAIXO', p.frisoAbaParte, baixo, 0)];
        for (let i = 0; i < nFris; i++) {
          partes.push(friso(i + 1));
          if (i < nFris - 1) partes.push(pedaco(`LAT_MEIO${i + 1}`, `LAT. MEIO${nFris > 2 ? ` ${i + 1}` : ''}`, p.frisoAbaParte, meio, p.frisoAbaParte));
        }
        partes.push(pedaco('LAT_CIMA', 'LAT. CIMA', p.abaTopo, cima, p.frisoAbaParte));
        return partes;
      }
      avisos.push(`Friso na lateral ${sufixo}: as distâncias (${dBase} mm da base, ${dEntre} mm entre frisos) não cabem na altura de ${A} mm — frisos fora do desenho.`);
    }
    return [pedaco('LAT', 'LAT.', p.abaTopo, corpo, 0)];
  };

  // ── TAMPA = teto (24): retângulo (L − 20) × (P − 20). ──────────────────────
  const tw = arred(L - p.tampaFolga), th = arred(P - p.tampaFolga);
  const tampa: Peca = {
    id: 'TAMPA', nome: 'TAMPA', bitola: 24, w: tw, h: th,
    contorno: [[0, 0], [tw, 0], [tw, th], [0, th], [0, 0]], furos: [], dobras: [],
  };

  return { pecas: [...frentes, ...costas, ...lateral('ESQ'), ...lateral('DIR'), tampa], avisos };
}

/** Planifica o modelo pedido (hoje Box e Piramidal). */
export function planificar(e: EntradaPlanificacao, p: ParametrosDesenho): ResultadoPecas {
  if (e.modelo === 'Piramidal') return planificarPiramidal(e, p);
  if (e.modelo === 'Linea') return planificarLinea(e, p);
  if (e.modelo === 'Tube') return planificarTube(e, p);
  return planificarBox(e, p);
}

/** Espelha a peça na horizontal (para o par esquerdo/direito: a chapa é cortada com o PVC para cima). */
function espelharPeca(pc: Peca, sufixoId: string, sufixoNome: string): Peca {
  const mx = (x: number) => arred(pc.w - x);
  return {
    ...pc, id: `${pc.id}${sufixoId}`, nome: `${pc.nome}${sufixoNome}`,
    contorno: pc.contorno.map(([x, y]) => [mx(x), y] as Ponto),
    furos: pc.furos.map((f) => ({ ...f, x: mx(f.x) })),
    dobras: pc.dobras.map(([x1, y1, x2, y2]) => [mx(x1), y1, mx(x2), y2] as [number, number, number, number]),
    recortes: pc.recortes?.map((r) => ({ ...r, x: mx(r.x + r.w) })),
  };
}

// ── LÍNEA (só o corpo, sem a carenagem) ─────────────────────────────────────
// Do exemplo "Coifa Línea Orlando" (900 × 650 × 150, carenagem 350 × 300; Levi, 04/12):
// frente e costa (898 × 456): bainha 15, painel das lâmpadas 90, face (altura − 2 dobras = 148), a parte que vira o
// teto ((P − profundidade da carenagem)/2 − 2 dobras = 173), aba 20 e bainha 10; duas peças laterais do teto
// (274 + 20 × 298 + 20 + 20), que com as partes de 173 fecham o teto deixando o recorte da carenagem; duas tiras
// das bandejas dos filtros (50 × 468 + 2 abas de 15); e as duas laterais da coifa (altura × profundidade).
function planificarLinea(e: EntradaPlanificacao, p: ParametrosDesenho): ResultadoPecas {
  const avisos: string[] = [];
  const L = e.width, P = e.depth, A = e.height;
  const cw = e.carenagemWidth ?? 0, cd = e.carenagemDepth ?? 0;
  const a = p.acrescimoDobra;
  if (!(cw > 0 && cd > 0 && cw < L && cd < P)) {
    return { pecas: [], avisos: ['Línea: informe a largura e a profundidade da carenagem (menores que as da coifa) — elas definem o recorte do teto.'] };
  }
  if (!(A > 2 * a)) return { pecas: [], avisos: ['Línea: a altura do corpo é pequena demais para planificar.'] };

  const ilha = e.mount === 'Ilha';
  const W = arred(L - 2 * a);
  const face = arred(A - 2 * a);
  // Parte que vira o teto: Ilha, metade para a frente e metade para a costa; Parede, o recorte fica no fundo (tudo na frente).
  const faixaFrente = ilha ? (P - cd) / 2 : P - cd;
  const faixaCosta = ilha ? (P - cd) / 2 : 0;
  const flapFrente = arred(faixaFrente - 2 * a);
  const flapCosta = faixaCosta > 0 ? arred(faixaCosta - 2 * a) : 0;
  const lamp = repartirLampadas(e);
  const dL = diametroFuroLampada(e.aplicacao, p);
  const nBot = Math.max(0, Math.round(e.qtdBotoes));
  if (flapFrente <= 0) avisos.push('Línea: a carenagem ocupa a profundidade inteira — não sobra faixa de teto na frente.');

  const faceFrente = (id: string, nome: string, bainha: number, flap: number, lampadas: number, comComando: boolean): Peca => {
    const yPainel = bainha;                         // início do painel das lâmpadas
    const yFace = yPainel + p.frentePainel;         // início da face
    const yFlap = yFace + face;                     // início da parte do teto
    const yAba = yFlap + flap;                      // início da aba
    const yTopo = yAba + p.lineaAbaTeto;            // início da bainha final
    const H = arred(yTopo + p.lineaBainhaTopo);
    const furos: FuroPeca[] = [];
    lampadasNaFaixa(lampadas, 0, W, L, dL, p).forEach((x) => furos.push({ x: arred(x), y: arred(yPainel + p.frentePainel / 2), d: dL }));
    if (flap > 0) {
      // 3 furos de aparafusar a carenagem, na aba.
      [-1, 0, 1].forEach((k) => furos.push({ x: arred(W / 2 + k * p.lineaEspacoFurosCarenagem), y: arred(yAba + p.lineaAbaTeto / 2), d: p.lineaFuroCarenagem }));
    }
    const yMeioFace = arred(yFace + face / 2);
    if (e.logo) {
      [-1, 1].forEach((k) => furos.push({ x: arred(W / 2 + (k * p.lineaEspacoFurosLogo) / 2), y: yMeioFace, d: p.lineaFuroLogo }));
    }
    if (comComando && nBot > 0) {
      const [lado, alinh] = (e.posicaoComando ?? 'frente-centro').split('-') as ['frente' | 'embaixo', 'esquerda' | 'centro' | 'direita'];
      if (lado === 'embaixo') avisos.push('Línea: comando "embaixo" ainda não tem regra de oficina — desenhado na face da frente.');
      const dia = e.tipoControle === 'botoeira' ? p.furoBotoeira : p.furoBotao;
      const nF = e.tipoControle === 'botoeira' ? FURO_PADRAO.botoesPorBotoeira : nBot;
      const passo = e.tipoControle === 'botoeira' ? p.espacoBotoeira : dia + p.espacoBotoeira;
      const total = (nF - 1) * passo;
      const margem = 80;
      const cx = alinh === 'esquerda' ? margem + total / 2 : alinh === 'direita' ? W - margem - total / 2 : W / 2;
      if (e.logo && alinh === 'centro') avisos.push('Línea: o logo e o comando ficam no mesmo ponto (centro da face) — escolha outra posição do comando.');
      for (let i = 0; i < nF; i++) furos.push({ x: arred(cx - total / 2 + i * passo), y: yMeioFace, d: dia });
    }
    const dobras: Peca['dobras'] = [yPainel, yFace, yFlap, ...(flap > 0 ? [yAba, yTopo] : [yTopo])]
      .map((y) => [0, arred(y), W, arred(y)] as [number, number, number, number]);
    const contorno: Ponto[] = [[0, 0], [W, 0], [W, H], [0, H], [0, 0]];
    todosFurosDentro(nome, contorno, furos, avisos);
    return { id, nome, bitola: 22, w: W, h: H, contorno, furos, dobras };
  };
  const frente = faceFrente('FRENTE', 'FRENTE', p.lineaBainhaFrente, flapFrente, lamp.frente, true);
  const costa = faceFrente('COSTA', 'COSTA', p.lineaBainhaCosta, flapCosta, lamp.fundo, false);
  if (!ilha) avisos.push('Línea de parede: a costa foi desenhada sem a parte do teto (o recorte da carenagem fica no fundo) — confirme com o Levi.');

  // Peças laterais do teto (lados do recorte da carenagem): 274 + 20 × 298 + 20 + 20.
  const lw = arred((L - cw) / 2 - a), lh = arred(cd - 2 * a), ab = p.lineaTetoLateralAba;
  const hTeto = arred(ab + lh + ab);
  // A chapa é cortada com o PVC (escovado) para cima: o par precisa ser espelhado (Levi, 24/12) — a esquerda tem a
  // aba do lado do recorte da carenagem à direita; a direita, à esquerda. Antes as duas saíam iguais.
  const tetoLateralBase = (): Peca => ({
    id: 'TETO_LAT_ESQ', nome: 'TETO LATERAL ESQ', bitola: 22, w: arred(lw + ab), h: hTeto,
    contorno: [[0, 0], [lw, 0], [lw, ab], [lw + ab, ab], [lw + ab, hTeto - ab], [lw, hTeto - ab], [lw, hTeto], [0, hTeto], [0, 0]],
    furos: [{ x: arred(lw + ab / 2), y: arred(hTeto / 2), d: p.lineaFuroCarenagem }],
    dobras: [[0, ab, lw, ab], [0, arred(hTeto - ab), lw, arred(hTeto - ab)], [lw, ab, lw, arred(hTeto - ab)]],
  });

  // Tiras das bandejas dos filtros: 50 × (P − 2 painéis − 2 dobras) + 2 abas de 15; par espelhado.
  const comp = arred(P - 2 * p.frentePainel - 2 * a);
  const bw = p.lineaBandejaLargura, ba = p.lineaBandejaAba;
  const hB = arred(ba + comp + ba);
  const bandeja: Peca = {
    id: 'BANDEJA_1', nome: 'BANDEJA 1', bitola: 22, w: arred(bw + ba), h: hB,
    contorno: [[0, 0], [bw, 0], [bw, ba], [bw + ba, ba], [bw + ba, ba + comp], [bw, ba + comp], [bw, hB], [0, hB], [0, 0]],
    furos: [],
    dobras: [[0, ba, bw, ba], [0, ba + comp, bw, ba + comp], [bw, ba, bw, ba + comp]],
  };
  if (comp <= 0) avisos.push('Línea: a profundidade é pequena demais para as bandejas dos filtros.');

  // Laterais da coifa (pedido de 04/12): altura × profundidade. Parede: aba de 20 no fundo e embaixo; Ilha: só embaixo.
  const la = p.lineaLateralAba;
  const wb = arred(ilha ? P : P - a), hb = arred(A - a);
  const wL = arred(ilha ? wb : wb + la), hL = arred(hb + la);
  const lateralBase: Peca = {
    id: 'LATERAL_COIFA_DIR', nome: 'LATERAL DA COIFA DIR', bitola: 22, w: wL, h: hL,
    contorno: ilha
      ? [[0, 0], [wb, 0], [wb, hL], [0, hL], [0, 0]]
      : [[0, 0], [wb, 0], [wb, la], [wL, la], [wL, hL], [0, hL], [0, 0]],
    furos: [],
    dobras: ilha ? [[0, la, wb, la]] : [[0, la, wb, la], [wb, la, wb, hL]],
  };

  return {
    pecas: [
      frente, costa, tetoLateralBase(), espelharPeca({ ...tetoLateralBase(), id: 'TETO_LAT_DIR', nome: 'TETO LATERAL DIR' }, '', ''), bandeja, espelharPeca({ ...bandeja, id: 'BANDEJA_2', nome: 'BANDEJA 2' }, '', ''),
      lateralBase, espelharPeca({ ...lateralBase, id: 'LATERAL_COIFA_ESQ', nome: 'LATERAL DA COIFA ESQ' }, '', ''),
    ],
    avisos: [...avisos, 'Línea: a carenagem e o comando eletrônico (recorte de 116 × 19) não entram no desenho.'],
  };
}

// ── TUBE ────────────────────────────────────────────────────────────────────
// Do exemplo "Coifa Tube Orlando" (Ø450 × 915, Ilha, depuradora; Levi, 04/12): o corpo é uma chapa 24 calandrada.
// Ilha: 2 metades soldadas, cada uma com π·D/2 de área útil + 10 de aba de cada lado (706 + 20 = 726); Parede: peça
// única (π·D + abas), com a emenda junto à parede e a botoeira do lado oposto. A depuradora leva duas grades de
// slots 10 × 25 nos cantos de cima; a exaustora não tem os furos.
function planificarTube(e: EntradaPlanificacao, p: ParametrosDesenho): ResultadoPecas {
  const avisos: string[] = [];
  const D = e.width, H = e.height;
  if (!(D > 0 && H > 0)) return { pecas: [], avisos: ['Tube: informe o diâmetro e a altura.'] };
  const ilha = e.mount === 'Ilha';
  const util = Math.floor(ilha ? (Math.PI * D) / 2 : Math.PI * D);
  const W = arred(util + 2 * p.tubeAba);
  const depuradora = e.funcao === 'depuradora';
  const nBot = FURO_PADRAO.botoesPorBotoeira;

  const corpo = (n: 1 | 2): Peca => {
    const furos: FuroPeca[] = [];
    // Botoeira: numa só peça (a 1ª), em coluna vertical.
    if (n === 1) {
      const x = ilha ? W / 2 - p.tubeBotoeiraDesloc : W / 2;
      for (let i = 0; i < nBot; i++) furos.push({ x: arred(x), y: arred(p.tubeBotoeiraY + p.furoBotoeira / 2 + i * p.espacoBotoeira), d: p.furoBotoeira });
    }
    const recortes: NonNullable<Peca['recortes']> = [];
    if (depuradora) {
      const larguraGrade = (p.tubeSlotColunas - 1) * p.tubeSlotPassoX + p.tubeSlotLargura;
      const xEsq = p.tubeGradeMargemLado, xDir = W - p.tubeGradeMargemLado - larguraGrade;
      for (let j = 0; j < p.tubeSlotLinhas; j++) {
        const y = H - p.tubeGradeMargemTopo - p.tubeSlotAltura - j * p.tubeSlotPassoY;
        for (let i = 0; i < p.tubeSlotColunas; i++) {
          for (const x0 of [xEsq, xDir]) recortes.push({ x: arred(x0 + i * p.tubeSlotPassoX), y: arred(y), w: p.tubeSlotLargura, h: p.tubeSlotAltura });
        }
      }
      if (xDir < xEsq + larguraGrade) avisos.push('Tube: as duas grades de slots se encontram — diâmetro pequeno demais para a depuração.');
      if (H < p.tubeGradeMargemTopo + (p.tubeSlotLinhas - 1) * p.tubeSlotPassoY + p.tubeSlotAltura) avisos.push('Tube: a altura é pequena demais para a grade de slots.');
    }
    return {
      id: `TUBE_${n}`, nome: ilha ? `TUBE METADE ${n}` : 'TUBE', bitola: 24, w: W, h: H,
      contorno: [[0, 0], [W, 0], [W, H], [0, H], [0, 0]], furos,
      dobras: [[p.tubeAba, 0, p.tubeAba, H], [arred(W - p.tubeAba), 0, arred(W - p.tubeAba), H]],
      recortes,
    };
  };
  const pecas = ilha ? [corpo(1), corpo(2)] : [corpo(1)];
  avisos.push('Tube: as peças auxiliares do exemplo (2 de 455 × 100 e 2 de 110 × 335 com furo Ø56) ainda não entram no desenho — falta a explicação delas.');
  return { pecas, avisos };
}

// ── PIRAMIDAL (tronco de 4 águas) ───────────────────────────────────────────
// Do desenho "Coifas Paulo New G" (Ilha 1100 × 700 × 400, teto 400 × 350, painel 80):
// o corpo é um tronco de pirâmide de altura R = A − painel; cada face é um
// trapézio de altura inclinada √(recuo² + R²), em que recuo é a metade da
// diferença entre a base e o teto (na frente, pela profundidade; na lateral,
// pela largura). Confere com o desenho: frente 364,73 e lateral 474,24 para
// R = 320, e a aresta (505,50) é a mesma nas duas. Abaixo do tronco, a frente
// tem o painel vertical (80), o painel das lâmpadas (90) e a bainha (15); a
// lateral só o painel vertical, com +1 mm (tem uma dobra a menos).
function planificarPiramidal(e: EntradaPlanificacao, p: ParametrosDesenho): ResultadoPecas {
  const avisos: string[] = [];
  const L = e.width, P = e.depth, A = e.height;
  const tw = e.tetoWidth ?? 0, td = e.tetoDepth ?? 0;
  const painel = Math.max(0, e.alturaPainel ?? 0);
  const a = p.acrescimoDobra;
  const R = A - painel;
  if (!(tw > 0 && td > 0 && tw < L && td < P)) {
    return { pecas: [], avisos: ['Piramidal: informe o teto (menor que a largura e a profundidade) para planificar.'] };
  }
  if (!(R > 0)) return { pecas: [], avisos: ['Piramidal: a altura precisa ser maior que o painel da frente.'] };
  if (painel <= 0) avisos.push('Piramidal sem painel vertical: o comando (botoeira/botões) não tem onde ficar e não entra no desenho.');

  const dxF = (L - tw) / 2, dxL = (P - td) / 2;      // recuo de cada lado na frente / na lateral
  const faceF = arred(Math.hypot(dxL, R));            // altura inclinada da frente (e da costa)
  const faceL = arred(Math.hypot(dxF, R));            // altura inclinada da lateral
  const lamp = repartirLampadas(e);
  const dL = diametroFuroLampada(e.aplicacao, p);
  const nBot = Math.max(0, Math.round(e.qtdBotoes));

  // Trapézio + abas: base `W` no fundo, `Wt` no topo, `yBase` de segmentos retos embaixo.
  const trapezio = (id: string, nome: string, bitola: 22 | 24, W: number, Wt: number, yBase: number, face: number,
    dobrasBase: number[], furos: FuroPeca[]): Peca => {
    const dx = (W - Wt) / 2;
    const yFace = yBase + face, H = arred(yFace + p.abaTopo);
    const pts: Ponto[] = [[0, 0], [W, 0], [W, yBase], [W - dx, yFace], [W - dx, H], [dx, H], [dx, yFace], [0, yBase], [0, 0]]
      .map(([x, y]) => [arred(x), arred(y)] as Ponto);
    const dobras: Peca['dobras'] = dobrasBase.map((y) => [0, y, W, y] as [number, number, number, number]);
    dobras.push([arred(dx), arred(yFace), arred(W - dx), arred(yFace)]);
    todosFurosDentro(nome, pts, furos, avisos);
    return { id, nome, bitola, w: W, h: H, contorno: pts, furos, dobras };
  };

  // Base da frente/costa: bainha + painel das lâmpadas + painel vertical.
  const yLampPainel = p.piramidalBainha + p.frentePainel;
  const yBaseF = yLampPainel + painel;
  const yLampada = arred(p.piramidalBainha + p.frentePainel / 2);
  const dobrasF = [p.piramidalBainha, yLampPainel, yBaseF].filter((y, i, v) => i === 0 || y > v[i - 1] + 0.01);

  const furosFrente: FuroPeca[] = lampadasNaFaixa(lamp.frente, 0, L, L, dL, p).map((x) => ({ x: arred(x), y: yLampada, d: dL }));
  if (nBot > 0 && painel > 0) {
    const [lado, alinh] = (e.posicaoComando ?? 'frente-centro').split('-') as ['frente' | 'embaixo', 'esquerda' | 'centro' | 'direita'];
    if (lado === 'embaixo') avisos.push('Piramidal: comando "embaixo" ainda não tem regra de oficina — foi desenhado no painel vertical da frente.');
    const dia = e.tipoControle === 'botoeira' ? p.furoBotoeira : p.furoBotao;
    const nF = e.tipoControle === 'botoeira' ? FURO_PADRAO.botoesPorBotoeira : nBot;
    const passo = e.tipoControle === 'botoeira' ? p.espacoBotoeira : dia + p.espacoBotoeira;
    const total = (nF - 1) * passo;
    const margem = 80;
    const cx = alinh === 'esquerda' ? margem + total / 2 : alinh === 'direita' ? L - margem - total / 2 : L / 2;
    const y = arred(yLampPainel + painel / 2);         // meio do painel vertical
    for (let i = 0; i < nF; i++) furosFrente.push({ x: arred(cx - total / 2 + i * passo), y, d: dia });
  }
  const frente = trapezio('FRENTE', 'FRENTE', 22, L, tw, yBaseF, faceF, dobrasF, furosFrente);

  const furosCosta: FuroPeca[] = lampadasNaFaixa(lamp.fundo, 0, L, L, dL, p).map((x) => ({ x: arred(x), y: yLampada, d: dL }));
  const costa = trapezio('COSTA', 'COSTA', 24, L, tw, yBaseF, faceF, dobrasF, furosCosta);
  if (e.mount === 'Parede') avisos.push('Piramidal de parede: a costa foi desenhada igual à frente (sem comando) — confirme com o Levi se tem outro formato.');

  // Laterais: só o painel vertical embaixo (+1 mm: uma dobra a menos).
  const yBaseL = arred(painel + a);
  const lateral = (n: 1 | 2) => trapezio(`LAT_${n}`, `LATERAL ${n}`, 22, P, td, yBaseL, faceL, [yBaseL], []);

  // Teto: retângulo (teto − folga), como na Box (aba de 20 em volta).
  const rw = arred(tw - p.tampaFolga), rh = arred(td - p.tampaFolga);
  const tampa: Peca = { id: 'TAMPA', nome: 'TETO', bitola: 24, w: rw, h: rh, contorno: [[0, 0], [rw, 0], [rw, rh], [0, rh], [0, 0]], furos: [], dobras: [] };

  avisos.push('Piramidal: as cantoneiras do exemplo (tiras de 50 × 548) e a carenagem ainda não entram no desenho — falta a regra de quantidade e medida.');
  return { pecas: [frente, costa, lateral(1), lateral(2), tampa], avisos };
}

// Ponto dentro do polígono (ray casting) — só para avisar de furo fora da peça.
function dentroDoPoligono(pt: Ponto, poly: Ponto[]): boolean {
  let dentro = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}
function todosFurosDentro(nome: string, contorno: Ponto[], furos: FuroPeca[], avisos: string[]) {
  furos.forEach((f) => {
    const bordas: Ponto[] = [[f.x - f.d / 2, f.y], [f.x + f.d / 2, f.y], [f.x, f.y - f.d / 2], [f.x, f.y + f.d / 2]];
    if (!bordas.every((b) => dentroDoPoligono(b, contorno))) avisos.push(`${nome}: furo Ø${f.d} em x=${f.x} fica fora da peça.`);
  });
}

// ── Encaixe nas chapas (MaxRects, com rotação) ──────────────────────────────

export interface PecaPosicionada { peca: Peca; x: number; y: number; girada: boolean }
export interface ChapaEncaixada {
  indice: number;
  bitola: 22 | 24;
  comprimento: number;
  largura: number;
  pecas: PecaPosicionada[];
  /** % da área da chapa ocupada pelas peças. */
  aproveitamento: number;
}

interface Rect { x: number; y: number; w: number; h: number }

function encaixarGrupo(pecas: Peca[], comprimento: number, largura: number, margem: number, espaco: number, bitola: 22 | 24, inicio: number, avisos: string[]): ChapaEncaixada[] {
  // Área útil aumentada de `espaco` e peças aumentadas de `espaco`: garante margem e folga entre peças.
  const areaW = comprimento - 2 * margem + espaco, areaH = largura - 2 * margem + espaco;
  const chapas: { livres: Rect[]; itens: PecaPosicionada[] }[] = [];
  const ordenadas = [...pecas].sort((a, b) => b.w * b.h - a.w * a.h);

  const melhorEm = (livres: Rect[], w: number, h: number) => {
    let melhor: { r: Rect; girada: boolean; score: number } | null = null;
    for (const r of livres) {
      // Peças sempre em pé (sentido do escovado) — nunca giram (Levi, 29/10).
      for (const girada of [false]) {
        const pw = girada ? h : w, ph = girada ? w : h;
        if (pw <= r.w + 1e-6 && ph <= r.h + 1e-6) {
          const score = Math.min(r.w - pw, r.h - ph);
          if (!melhor || score < melhor.score) melhor = { r, girada, score };
        }
      }
    }
    return melhor;
  };
  const cortar = (livres: Rect[], u: Rect): Rect[] => {
    const out: Rect[] = [];
    for (const r of livres) {
      if (u.x >= r.x + r.w || u.x + u.w <= r.x || u.y >= r.y + r.h || u.y + u.h <= r.y) { out.push(r); continue; }
      if (u.x > r.x) out.push({ x: r.x, y: r.y, w: u.x - r.x, h: r.h });
      if (u.x + u.w < r.x + r.w) out.push({ x: u.x + u.w, y: r.y, w: r.x + r.w - (u.x + u.w), h: r.h });
      if (u.y > r.y) out.push({ x: r.x, y: r.y, w: r.w, h: u.y - r.y });
      if (u.y + u.h < r.y + r.h) out.push({ x: r.x, y: u.y + u.h, w: r.w, h: r.y + r.h - (u.y + u.h) });
    }
    // remove retângulos contidos em outros
    return out.filter((a, i) => !out.some((b, j) => i !== j && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (a.w * a.h < b.w * b.h || (a.w * a.h === b.w * b.h && j < i))));
  };

  for (const peca of ordenadas) {
    const w = peca.w + espaco, h = peca.h + espaco;
    if (!(w <= areaW && h <= areaH)) {
      avisos.push(`${peca.nome} (${peca.w} × ${peca.h}) não cabe em pé numa chapa de ${comprimento} × ${largura} — a peça não pode ser deitada por causa do escovado.`);
      continue;
    }
    let colocada = false;
    for (const ch of chapas) {
      const m = melhorEm(ch.livres, w, h);
      if (!m) continue;
      const pw = m.girada ? h : w, ph = m.girada ? w : h;
      ch.itens.push({ peca, x: margem + m.r.x, y: margem + m.r.y, girada: m.girada });
      ch.livres = cortar(ch.livres, { x: m.r.x, y: m.r.y, w: pw, h: ph });
      colocada = true;
      break;
    }
    if (!colocada) {
      const ch = { livres: [{ x: 0, y: 0, w: areaW, h: areaH }] as Rect[], itens: [] as PecaPosicionada[] };
      chapas.push(ch);
      const m = melhorEm(ch.livres, w, h)!;
      const pw = m.girada ? h : w, ph = m.girada ? w : h;
      ch.itens.push({ peca, x: margem + m.r.x, y: margem + m.r.y, girada: m.girada });
      ch.livres = cortar(ch.livres, { x: m.r.x, y: m.r.y, w: pw, h: ph });
    }
  }
  return chapas.map((c, i) => ({
    indice: inicio + i, bitola, comprimento, largura, pecas: c.itens,
    aproveitamento: Math.round((c.itens.reduce((s, it) => s + it.peca.w * it.peca.h, 0) / (comprimento * largura)) * 1000) / 10,
  }));
}

/** Encaixa as peças em chapas (uma bitola por chapa). `comprimento` = chapa padrão (2000 ou 3000). */
export function encaixarNasChapas(pecas: Peca[], comprimento: number, p: ParametrosDesenho): { chapas: ChapaEncaixada[]; avisos: string[] } {
  const avisos: string[] = [];
  const chapas: ChapaEncaixada[] = [];
  ([22, 24] as const).forEach((b) => {
    const grupo = pecas.filter((x) => x.bitola === b);
    if (grupo.length === 0) return;
    chapas.push(...encaixarGrupo(grupo, comprimento, p.larguraChapa, p.margemChapa, p.espacoPecas, b, chapas.length + 1, avisos));
  });
  return { chapas, avisos };
}

/** Pontos de uma peça já posicionada na chapa (com rotação de 90° quando girada). */
export function pontoNaChapa(pp: PecaPosicionada, [x, y]: Ponto): Ponto {
  // girada: (x, y) → (y, x) — espelha; para manter a peça "de frente" gira 90° anti-horário: (x,y) → (h − y, x).
  if (!pp.girada) return [arred(pp.x + x), arred(pp.y + y)];
  return [arred(pp.x + (pp.peca.h - y)), arred(pp.y + x)];
}

// ── DXF (R12, ASCII: o formato mais aceito por programas de corte) ─────────

export interface OpcoesDxf { linhasDeDobra?: boolean; rotulos?: boolean }

/**
 * Gera o DXF de uma chapa: contornos, furos e piques de dobra na camada CORTE.
 * Em cada dobra vai só um pique de 1mm nas duas extremidades, para guiar o
 * operador da dobradeira (Levi, 22/10) — a linha inteira da dobra não é
 * desenhada, a menos que `linhasDeDobra` seja ligado (camada DOBRA).
 */
export function dxfDaChapa(chapa: ChapaEncaixada, op: OpcoesDxf = {}): string {
  const f = (n: number) => (Math.round(n * 1000) / 1000).toString();
  const linhas: string[] = [];
  const add = (...v: (string | number)[]) => v.forEach((x) => linhas.push(String(x)));
  const linha = (camada: string, a: Ponto, b: Ponto) => add(0, 'LINE', 8, camada, 62, 7, 10, f(a[0]), 20, f(a[1]), 30, 0, 11, f(b[0]), 21, f(b[1]), 31, 0);
  const circulo = (camada: string, c: Ponto, d: number) => add(0, 'CIRCLE', 8, camada, 62, 7, 10, f(c[0]), 20, f(c[1]), 30, 0, 40, f(d / 2));
  const texto = (camada: string, p: Ponto, h: number, t: string, girado = false) => add(0, 'TEXT', 8, camada, 62, 7, 10, f(p[0]), 20, f(p[1]), 30, 0, 40, f(h), 1, t, ...(girado ? [50, 90] : []));

  add(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 0, 'ENDSEC');
  add(0, 'SECTION', 2, 'TABLES');
  add(0, 'TABLE', 2, 'LTYPE', 70, 1, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, 0, 0, 'ENDTAB');
  // Tudo em branco (cor 7): o Levi desenha em fundo escuro no Cadcraft/AutoCAD (01/11).
  const camadas: [string, number][] = [['0', 7], ['CORTE', 7], ['DOBRA', 7], ['TEXTO', 7]];
  add(0, 'TABLE', 2, 'LAYER', 70, camadas.length);
  camadas.forEach(([n, c]) => add(0, 'LAYER', 2, n, 70, 0, 62, c, 6, 'CONTINUOUS'));
  add(0, 'ENDTAB', 0, 'ENDSEC');
  add(0, 'SECTION', 2, 'ENTITIES');

  // Contorno da chapa (referência).
  const C: Ponto[] = [[0, 0], [chapa.comprimento, 0], [chapa.comprimento, chapa.largura], [0, chapa.largura], [0, 0]];
  for (let i = 0; i < 4; i++) linha('0', C[i], C[i + 1]);

  chapa.pecas.forEach((pp) => {
    const P = (pt: Ponto) => pontoNaChapa(pp, pt);
    const c = pp.peca.contorno;
    for (let i = 0; i < c.length - 1; i++) linha('CORTE', P(c[i]), P(c[i + 1]));
    pp.peca.furos.forEach((fu) => circulo('CORTE', P([fu.x, fu.y]), fu.d));
    (pp.peca.recortes ?? []).forEach((r) => {
      const q: Ponto[] = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h], [r.x, r.y]];
      for (let i = 0; i < 4; i++) linha('CORTE', P(q[i]), P(q[i + 1]));
    });
    pp.peca.dobras.forEach(([x1, y1, x2, y2]) => {
      // marcas de 1mm nas duas pontas da dobra
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
      const u: Ponto = [dx / len, dy / len];
      linha('CORTE', P([x1, y1]), P([x1 + u[0], y1 + u[1]]));
      linha('CORTE', P([x2 - u[0], y2 - u[1]]), P([x2, y2]));
      if (op.linhasDeDobra) linha('DOBRA', P([x1, y1]), P([x2, y2]));
    });
    if (op.rotulos !== false) {
      const cx = pp.peca.w / 2, cy = pp.peca.h / 2;
      texto('TEXTO', P([cx - 60, cy]), 25, pp.peca.nome, pp.girada);
    }
  });
  add(0, 'ENDSEC', 0, 'EOF');
  return linhas.join('\r\n') + '\r\n';
}
