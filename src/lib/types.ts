export type ProductVariation = {
  id: string;
  material: string;
  price: number;
};

export type Product = {
  id: string;
  group?: string;
  category: string;
  model: string;
  measurement: string;
  variations: ProductVariation[];
};

export type Customer = {
  id: string;
  name: string;
  tradeName?: string;
  cnpj?: string;
  ie?: string;
  contactName?: string;
  contactPhone?: string;
  email?: string;
  address?: string;
  addressStreet?: string;
  addressNumber?: string;
  addressComplement?: string;
  neighborhood?: string;
  zipCode?: string;
  city?: string;
  state?: string;
  notes?: string;
  category?: string;
  rating?: number;
  totalSpent?: number;
  joinDate?: string;
  company?: string;
  financialStatus?: 'Pago' | 'Em dia' | 'Vencido';
  productionStatus?: 'Em orçamento' | 'Aprovado' | 'Produção' | 'Entrega' | 'Concluído' | 'Devolução para ajuste' | 'Pausado';
};

export type ProductionStatus = {
  concluidoEm: string | null;
  entregueEm: string | null;
};

// Medidas exatas de uma coifa calculada na Calculadora e enviada para o
// orçamento — permitem redesenhar o 3D sem adivinhar profundidade/altura.
export type CoifaParamsSalvos = {
  modelo: 'Box' | 'Piramidal' | 'Linea' | 'Tube';
  width: number;
  depth: number;
  height: number;
  tetoWidth?: number;
  tetoDepth?: number;
  carenagemWidth?: number;
  carenagemDepth?: number;
  carenagemHeight?: number;
  tipoAplicacao: 'Cozinha' | 'Churrasqueira';
  tipoInstalacao: 'Parede' | 'Ilha';
  material?: string;
  filtro?: 'nenhum' | 'aluminio' | 'inercial_430' | 'inercial_304';
  coletor?: 'nenhum' | 'simples' | 'duplo';
  frisoFrente?: boolean;
  frisoLD?: boolean;
  frisoLE?: boolean;
  frisoLinhas?: number;
  /** Posição dos frisos no desenho (mm): da base ao 1º friso e entre frisos. Ausente = 200 / 200. */
  frisoDistBase?: number;
  frisoDistEntre?: number;
  /** Filtro inercial: inclinado (padrão) ou reto — só desenho. */
  tipoFiltroInercial?: 'inclinado' | 'reto';
  /** Línea e Tube: exaustora (padrão) ou depuradora — a Tube depuradora tem os furos de depuração. Só desenho. */
  funcao?: 'exaustora' | 'depuradora';
  /** Línea: com os furos do logo (nem toda Línea leva). Só desenho. */
  logo?: boolean;
  /** Dados do cálculo que não aparecem no desenho — guardados para reabrir o item na Calculadora. */
  larguraPadrao?: number;
  larguraPadraoCarenagem?: number;
  comCarenagem?: boolean;
  outros?: number;
  paintingCost?: number;
  qtdLampadas?: number;
  qtdBotoes?: number;
  /** Botões avulsos ou botoeira (placa de 5 botões). Ausente = botoeira. */
  controle?: 'botoes' | 'botoeira';
  /** Parede: lâmpadas na frente (padrão) ou junto à parede. */
  posicaoLampadas?: 'frente' | 'parede';
  /** Piramidal: altura do painel vertical da frente (onde ficam botoeira/botões), em mm. 0/ausente = sem painel. Só desenho — não muda o preço. */
  alturaPainel?: number;
  /** Posição dos botões/botoeira (frente ou embaixo × esquerda/centro/direita). Ausente = frente-centro. */
  posicaoComando?: 'frente-esquerda' | 'frente-centro' | 'frente-direita' | 'embaixo-esquerda' | 'embaixo-centro' | 'embaixo-direita';
  /**
   * true quando o desenho foi definido à mão pelo usuário no orçamento (item
   * sem dados suficientes). Nesse caso o desenho vale exatamente o que foi
   * digitado, sem a checagem contra a coluna Medida.
   */
  manual?: boolean;
};

export type QuoteItem = {
  id: string;
  productId?: string;   // referência ao produto cadastrado
  name: string;
  category?: string;
  material: string;
  measurement: string;
  quantity: number;
  unitPrice: number;
  total: number;
  tax?: number;
  notes?: string;
  productionStatus?: ProductionStatus;
  coifaParams?: CoifaParamsSalvos;
  /** O usuário marcou que este item não precisa de imagem (ex: não é coifa). */
  semDesenho?: boolean;
};

export type Quote = {
  id: string;
  quoteNumber: number;
  customerId: string;
  customerName: string;
  customerDetails?: {
    cnpj?: string;
    contactName?: string;
    contactPhone?: string;
    email?: string;
  };
  obra?: string;
  status: 'rascunho' | 'enviado' | 'aprovado' | 'rejeitado' | 'faturado' | 'produzindo' | 'entregue' | 'aguardando';
  items: QuoteItem[];
  subtotal: number;
  total: number;
  freight?: number;
  discount?: number;
  date: string;
  expiryDate?: string;
  deliveryTime?: string;
  manufacturingDeadline?: string;
  actualDeliveryDate?: string;
  osNumber?: number;
  notes?: string;
  paymentTerms?: string;
  warranty?: string;
};

export type FinancialTransaction = {
  id: string;
  idLanc?: number;
  description: string;
  amount: number;
  type: 'entrada' | 'saida';
  category: string;
  transactionDate: string;
  dueDate?: string;
  status: 'pago' | 'pendente';
  relatedType?: string;
  relatedId?: string;
};

export type ChartOfAccount = {
  id: string;
  name: string;
  type: 'entrada' | 'saida';
};

export type SupplierPerformance = {
  price: number;
  quality: number;
  delivery: number;
};

export type Supplier = {
  id: string;
  name: string;
  cnpj?: string;
  category: string;
  contactName: string;
  phone: string;
  email?: string;
  rating?: number;
  totalSpent?: number;
  joinDate?: string;
  performance?: SupplierPerformance;
};

export type Material = {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  minQuantity: number;
  unitCost: number;
  supplierId?: string;
  supplierName?: string;
  category?: string;
  // Dimensões/Especificação — usados por materiais da categoria "Chapa".
  width?: number;
  height?: number;
  bitola?: number;
};

export type ScheduleItem = {
  quoteId: string;
  itemIndex: number;
  pedido: number;
  osNumber?: number;
  data: string;
  cliente: string;
  obra: string;
  produto: string;
  material: string;
  categoria: string;
  previsao: string;
  concluidoEm: string | null;
  entregueEm: string | null;
};

export type FabricadoItem = {
  quoteId: string;
  osNumber?: number;
  pedido: number;
  obra?: string;
  cliente: string;
  categoria: string;
  produto: string;
  quantidade: number;
  valor: number;
  dataConclusao: string; // ISO — concluidoEm ?? entregueEm ?? data do orçamento
};

export type OsItem = {
  name: string;
  material: string;
  measurement: string;
  quantity: number;
  notes?: string;
};

export type OrdemServico = {
  id: string;
  osNumber: number;
  quoteId?: string;
  quoteNumber?: number;
  customerName?: string;
  obra?: string;
  description?: string; // nomes dos itens a produzir (customItems > items do orçamento)
  status: 'aberta' | 'em_andamento' | 'concluida' | 'cancelada';
  notes?: string;
  customItems?: OsItem[] | null;
  /** Operador (nome) responsável pela OS. */
  operador?: string;
  /** Valor da mão de obra (R$): vem da tabela de mão de obra, com ajuste manual. */
  maoDeObra?: number;
  createdAt: string;
  updatedAt?: string;
  deliveryTime?: string; // manufacturing_deadline || delivery_time do orçamento vinculado
};

export type UserProfile = {
  id: string;
  email: string;
  name?: string;
  role: 'admin' | 'producao';
  createdAt?: string;
};

export type StockMovement = {
  id: string;
  materialId: string;
  materialName?: string;
  movementType: 'entrada' | 'consumo' | 'ajuste';
  quantity: number;
  unitCost?: number;
  totalCost?: number;
  supplierId?: string;
  supplierName?: string;
  reference?: string;
  notes?: string;
  date: string;
  createdAt: string;
};

// Extended type for calculator page (sheet metal with dimensions)
export type RawMaterial = Material & {
  width?: number;
  height?: number;
  thickness?: number;
  density?: number;
  price: number;
};

// ─── NF-e ────────────────────────────────────────────────────

export type NfeSettings = {
  id: string;
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  ie: string;
  crt: 1 | 3;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  municipio: string;
  cMun: string;
  uf: string;
  cUF: number;
  cep: string;
  telefone: string;
  proximaNf: number;
  serie: number;
  ambiente: '1' | '2';
  naturezaOp: string;
};

export type NotaFiscalItem = {
  id: string;
  cProd: string;
  xProd: string;
  ncm: string;
  cfop: string;
  uCom: string;
  qCom: number;
  vUnCom: number;
  vProd: number;
  ipiCst: string;
};

export type NotaFiscal = {
  id: string;
  nfNumber: number;
  serie: number;
  quoteId?: string;
  customerName: string;
  customerDoc: string;
  naturezaOp: string;
  cfop: string;
  items: NotaFiscalItem[];
  totalProdutos: number;
  totalFrete: number;
  totalNf: number;
  regimeTrib: 1 | 3;
  modFrete: number;
  tpPagamento: string;
  status: 'rascunho' | 'xml_gerado' | 'emitida' | 'cancelada';
  xmlGerado?: string;
  chaveAcesso?: string;
  protocolo?: string;
  dataEmissao: string;
  observacoes?: string;
  createdAt: string;
  updatedAt: string;
};

// ── Motor de cálculo de coifas (calculadora) ────────────────────────────────

export type IluminacaoRow = {
  id: string;
  tipoCoifa: 'Churrasqueira' | 'Cozinha';
  tipoInstalacao: 'Parede' | 'Ilha';
  medida: number;
  qtdLampadas: number;
  qtdFonte: number;
  qtdBotoeira: number;
  qtdBotao: number;
  qtdChicote: number;
};

export type MaoDeObraRow = {
  id: string;
  medida: number;
  modelo: 'Box' | 'Piramidal' | 'Linea' | 'Tube' | 'Ilha';
  valor: number;
};

export type ParametrosGlobais = Record<string, number>;

export type CalculatorReferenceData = {
  // Materiais de chapa vêm do Estoque (materials, categoria "Chapa") — não
  // de uma tabela separada, para que o preço fique sempre sincronizado com
  // o que é realmente comprado/atualizado no Estoque.
  materiaisEstoque: RawMaterial[];
  // Componentes elétricos (lâmpada, fonte, botoeira, botão, chicote) também
  // vêm do Estoque (categoria "Elétrico Coifa"), no lugar dos preços fixos
  // que ficavam em parametros_globais.
  eletricosEstoque: RawMaterial[];
  tabelaIluminacao: IluminacaoRow[];
  maoDeObra: MaoDeObraRow[];
  parametros: ParametrosGlobais;
};
