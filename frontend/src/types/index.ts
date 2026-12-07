export type Papel = 'ADMIN' | 'ESTOQUISTA' | 'NUTRICIONISTA'
export type StatusNota = 'RASCUNHO' | 'RETIRADA'

export interface UsuarioResponse {
  id: number
  login: string
  nome: string
  papel: Papel
  ativo: boolean
  precisaRedefinirSenha?: boolean
}

export interface RedefinirSenhaInicialRequest {
  novaSenha: string
  confirmarSenha: string
}

export interface AlterarSenhaRequest {
  senhaAtual: string
  novaSenha: string
  confirmarSenha: string
}

export interface TokenResponse {
  token: string
  tipo: string
  expiraEmMinutos: number
  usuario: UsuarioResponse
}

export interface RegistroRequest {
  login: string
  senha?: string
  nome: string
  papel: Papel
}

export interface LoginRequest {
  login: string
  senha: string
}

export interface AlterarUsuarioRequest {
  nome?: string
  papel?: Papel
  ativo?: boolean
  novaSenha?: string
}

export interface AlimentoRequest {
  nome: string
  unidade?: string
  categoria?: string | null
}

export interface AlimentoResponse {
  id: number
  nome: string
  unidade: string
  categoria?: string | null
}

export interface ItemEntradaRequest {
  alimentoId?: number | null
  novoAlimento?: AlimentoRequest | null
  quantidade: number
  lote: string
  validade: string
}

export interface EntradaRequest {
  dataEntrada?: string
  itens: ItemEntradaRequest[]
}

export interface InsumoResponse {
  id: number
  alimentoId: number
  alimento: string
  unidade: string
  quantidade: number
  lote: string
  validade: string
  dataEntrada: string
}

export interface EntradaResponse {
  notaId: number
  dataEntrada: string
  insumos: InsumoResponse[]
}

export interface EstoqueResumo {
  alimentoId: number
  alimento: string
  unidade: string
  quantidadeDisponivel: number
}

export interface IngredienteRequest {
  alimentoId: number
  quantidadePorKg: number
}

export interface ReceitaDto {
  modoPreparo: string
  tempoPreparoMinutos?: number | null
  rendimentoPorcoes?: number | null
}

export interface PratoRequest {
  nome: string
  categoria?: string | null
  fichaTecnica: IngredienteRequest[]
  receita: ReceitaDto
}

export interface IngredienteResponse {
  alimentoId: number
  alimento: string
  unidade: string
  quantidadePorKg: number
}

export interface PratoResponse {
  id: number
  nome: string
  categoria?: string | null
  fichaTecnica: IngredienteResponse[]
  receita: ReceitaDto
}

export interface DisponibilidadeResponse {
  possivel: boolean
  faltas: string[]
}

export interface ItemCardapioRequest {
  pratoId: number
  dia: string
  pesoKg: number
}

export interface CardapioRequest {
  semanaInicio: string
  itens: ItemCardapioRequest[]
}

export interface ItemCardapioResponse {
  id: number
  pratoId: number
  prato: string
  categoria?: string | null
  dia: string
  pesoKg: number
}

export interface CardapioResponse {
  id: number
  semanaInicio: string
  criadoPor: string
  notaRetiradaId?: number | null
  statusNotaRetirada?: StatusNota | null
  itens: ItemCardapioResponse[]
}

export interface ItemRetiradaResponse {
  id: number
  alimentoId: number
  alimento: string
  unidade: string
  quantidade: number
}

export interface NotaRetiradaResponse {
  id: number
  cardapioId: number
  status: StatusNota
  criadaEm: string
  retiradaEm: string | null
  itens: ItemRetiradaResponse[]
}

export interface AvaliacaoRequest {
  itemCardapioId: number
  nomeAvaliador: string
  nota: number
}

export interface ResumoAvaliacao {
  itemCardapioId: number
  prato: string
  dia: string
  media: number | null
  totalAvaliacoes: number
}

export interface AvaliacaoDetalhe {
  id: number
  nomeAvaliador: string
  nota: number
  criadaEm: string
}

export interface AvaliacaoPratoItemRequest {
  pratoId: number
  data: string
  nota: number
  tipoRefeicao?: string | null
}

export interface AvaliacaoVisitanteResponse {
  pratoId: number
  data: string
  nota: number
  tipoRefeicao?: string | null
}

export interface EstatisticaPrato {
  pratoId: number
  prato: string
  tipoRefeicao?: string | null
  media: number
  total: number
  distribuicao: Record<string, number>
  ultimaAvaliacao: string
}

export interface MediaDiaria {
  data: string
  media: number
  total: number
}

export interface MediaDiariaRefeicao {
  data: string
  tipoRefeicao: string
  media: number
  total: number
}

export interface EstatisticasAvaliacoesResponse {
  mediaGeral: number
  totalAvaliacoes: number
  melhorPrato: EstatisticaPrato | null
  piorPrato: EstatisticaPrato | null
  distribuicaoGeral: Record<string, number>
  serieDiaria: MediaDiaria[]
  serieDiariaPorRefeicao?: MediaDiariaRefeicao[]
  pratos: EstatisticaPrato[]
  tiposDisponiveis: string[]
}
