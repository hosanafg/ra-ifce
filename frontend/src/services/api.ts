import type {
  AlimentoRequest,
  AlimentoResponse,
  AlterarSenhaRequest,
  AlterarUsuarioRequest,
  AvaliacaoDetalhe,
  AvaliacaoPratoItemRequest,
  AvaliacaoRequest,
  AvaliacaoVisitanteResponse,
  CardapioRequest,
  CardapioResponse,
  DisponibilidadeResponse,
  EntradaRequest,
  EntradaResponse,
  EstatisticasAvaliacoesResponse,
  EstoqueResumo,
  InsumoResponse,
  ItemCardapioResponse,
  LoginRequest,
  NotaRetiradaResponse,
  PratoRequest,
  PratoResponse,
  RedefinirSenhaInicialRequest,
  RegistroRequest,
  ResumoAvaliacao,
  TokenResponse,
  UsuarioResponse,
} from '../types'

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || ''

export const TOKEN_KEY = 'cozinha_token'
export const USER_KEY = 'cozinha_user'
export const ADMIN_BACKUP_TOKEN_KEY = 'cozinha_admin_backup_token'
export const ADMIN_BACKUP_USER_KEY = 'cozinha_admin_backup_user'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY)
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    let msg = `Erro ${res.status}`
    try {
      const data = await res.json()
      if (typeof data?.erro === 'string') msg = data.erro
      else if (typeof data?.mensagem === 'string') {
        msg = data.mensagem
        if (data?.detalhes && typeof data.detalhes === 'object' && !Array.isArray(data.detalhes)) {
          const campos = Object.entries(data.detalhes as Record<string, unknown>)
            .map(([k, v]) => `${k}: ${String(v)}`)
            .join('; ')
          if (campos) msg = `${msg} (${campos})`
        }
      } else if (typeof data?.message === 'string') msg = data.message
      else if (typeof data?.detail === 'string') msg = data.detail
      else if (Array.isArray(data?.erros)) msg = data.erros.join('; ')
    } catch {
      /* ignore parse error */
    }
    throw new Error(msg)
  }

  if (res.status === 204) {
    return undefined as T
  }
  return res.json() as Promise<T>
}

// ---- Auth ----
export const loginApi = (body: LoginRequest) =>
  request<TokenResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) })

export const euApi = () => request<UsuarioResponse>('/api/auth/eu')

export const redefinirSenhaInicialApi = (body: RedefinirSenhaInicialRequest) =>
  request<TokenResponse>('/api/auth/redefinir-senha-inicial', {
    method: 'POST',
    body: JSON.stringify(body),
  })

export const alterarSenhaApi = (body: AlterarSenhaRequest) =>
  request<void>('/api/auth/alterar-senha', {
    method: 'PUT',
    body: JSON.stringify(body),
  })

// ---- Público ----
export const cardapioHojeApi = () => request<ItemCardapioResponse[]>('/api/publico/cardapio-hoje')

export const cardapioSemanaApi = (de: string, ate: string) =>
  request<ItemCardapioResponse[]>(`/api/publico/cardapio-semana?de=${encodeURIComponent(de)}&ate=${encodeURIComponent(ate)}`)

export const avaliarPratoApi = (body: AvaliacaoRequest) =>
  request<{ mensagem: string }>('/api/publico/avaliacoes', {
    method: 'POST',
    body: JSON.stringify(body),
  })

const CLIENTE_TOKEN_KEY = 'cozinha_cliente_token'

export function getOrCreateClienteToken(): string {
  const existing = localStorage.getItem(CLIENTE_TOKEN_KEY)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (existing && uuidRegex.test(existing)) return existing
  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
          const r = (Math.random() * 16) | 0
          const v = c === 'x' ? r : (r & 0x3) | 0x8
          return v.toString(16)
        })
  localStorage.setItem(CLIENTE_TOKEN_KEY, generated)
  return generated
}

export const enviarAvaliacoesPratoApi = (
  clienteToken: string,
  avaliacoes: AvaliacaoPratoItemRequest[]
) =>
  request<{ mensagem: string; avaliacoes: AvaliacaoVisitanteResponse[] }>('/api/avaliacoes', {
    method: 'POST',
    headers: { 'X-Cliente-Token': clienteToken },
    body: JSON.stringify({ clienteToken, avaliacoes }),
  })

export const buscarAvaliacoesVisitanteApi = (data: string, token: string) =>
  request<AvaliacaoVisitanteResponse[]>(
    `/api/avaliacoes?data=${encodeURIComponent(data)}&token=${encodeURIComponent(token)}`
  )

export const estatisticasAvaliacoesAdminApi = (filtros?: {
  de?: string
  ate?: string
  tipoRefeicao?: string
}) => {
  const qs = new URLSearchParams()
  if (filtros?.de) qs.set('de', filtros.de)
  if (filtros?.ate) qs.set('ate', filtros.ate)
  if (filtros?.tipoRefeicao) qs.set('tipoRefeicao', filtros.tipoRefeicao)
  const query = qs.toString()
  return request<EstatisticasAvaliacoesResponse>(
    `/api/admin/avaliacoes/estatisticas${query ? `?${query}` : ''}`
  )
}

// ---- Admin Usuários ----
export const listarUsuariosApi = () => request<UsuarioResponse[]>('/api/admin/usuarios')

export const criarUsuarioApi = (body: RegistroRequest) =>
  request<UsuarioResponse>('/api/admin/usuarios', { method: 'POST', body: JSON.stringify(body) })

export const atualizarUsuarioApi = (id: number, body: AlterarUsuarioRequest) =>
  request<UsuarioResponse>(`/api/admin/usuarios/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })

export const desativarUsuarioApi = (id: number) =>
  request<void>(`/api/admin/usuarios/${id}`, { method: 'DELETE' })

export const excluirUsuarioApi = (id: number) =>
  request<void>(`/api/admin/usuarios/${id}?permanente=true`, { method: 'DELETE' })

export const tokenSuporteApi = (id: number) =>
  request<TokenResponse>(`/api/admin/usuarios/${id}/token-suporte`, { method: 'POST' })

// ---- Alimentos & Estoque ----
export const listarAlimentosApi = () => request<AlimentoResponse[]>('/api/alimentos')

export const criarAlimentoApi = (body: AlimentoRequest) =>
  request<AlimentoResponse>('/api/alimentos', { method: 'POST', body: JSON.stringify(body) })

export const atualizarAlimentoApi = (id: number, body: AlimentoRequest) =>
  request<AlimentoResponse>(`/api/alimentos/${id}`, { method: 'PUT', body: JSON.stringify(body) })

export const excluirAlimentoApi = (id: number) =>
  request<void>(`/api/alimentos/${id}`, { method: 'DELETE' })

export const registrarEntradaApi = (body: EntradaRequest) =>
  request<EntradaResponse>('/api/estoque/entradas', { method: 'POST', body: JSON.stringify(body) })

export const resumoEstoqueApi = () => request<EstoqueResumo[]>('/api/estoque/resumo')

export const listarInsumosApi = (filtros?: {
  dataEntrada?: string
  dataEntradaInicio?: string
  dataEntradaFim?: string
}) => {
  const qs = new URLSearchParams()
  if (filtros?.dataEntrada) qs.set('dataEntrada', filtros.dataEntrada)
  if (filtros?.dataEntradaInicio) qs.set('dataEntradaInicio', filtros.dataEntradaInicio)
  if (filtros?.dataEntradaFim) qs.set('dataEntradaFim', filtros.dataEntradaFim)
  const query = qs.toString()
  return request<InsumoResponse[]>(`/api/estoque/insumos${query ? `?${query}` : ''}`)
}

// ---- Pratos ----
export const listarPratosApi = () => request<PratoResponse[]>('/api/pratos')

export const criarPratoApi = (body: PratoRequest) =>
  request<PratoResponse>('/api/pratos', { method: 'POST', body: JSON.stringify(body) })

export const atualizarPratoApi = (id: number, body: PratoRequest) =>
  request<PratoResponse>(`/api/pratos/${id}`, { method: 'PUT', body: JSON.stringify(body) })

export const pratosDisponiveisApi = (params: { pesoKg?: number; porcoes?: number }) => {
  const qs = new URLSearchParams()
  if (params.porcoes != null) qs.set('porcoes', String(params.porcoes))
  else qs.set('pesoKg', String(params.pesoKg ?? 1))
  return request<PratoResponse[]>(`/api/pratos/disponiveis?${qs.toString()}`)
}

export const disponibilidadePratoApi = (
  id: number,
  params: { pesoKg?: number; porcoes?: number }
) => {
  const qs = new URLSearchParams()
  if (params.porcoes != null) qs.set('porcoes', String(params.porcoes))
  else qs.set('pesoKg', String(params.pesoKg ?? 1))
  return request<DisponibilidadeResponse>(`/api/pratos/${id}/disponibilidade?${qs.toString()}`)
}

// ---- Cardápios ----
export const listarCardapiosApi = () => request<CardapioResponse[]>('/api/cardapios')

export const buscarCardapioApi = (id: number) =>
  request<CardapioResponse>(`/api/cardapios/${id}`)

export const criarCardapioApi = (body: CardapioRequest) =>
  request<CardapioResponse>('/api/cardapios', { method: 'POST', body: JSON.stringify(body) })

export const atualizarCardapioApi = (id: number, body: CardapioRequest) =>
  request<CardapioResponse>(`/api/cardapios/${id}`, { method: 'PUT', body: JSON.stringify(body) })

export const excluirCardapioApi = (id: number) =>
  request<void>(`/api/cardapios/${id}`, { method: 'DELETE' })

export const avaliacoesCardapioApi = (id: number) =>
  request<ResumoAvaliacao[]>(`/api/cardapios/${id}/avaliacoes`)

export const avaliacoesItemApi = (itemId: number) =>
  request<AvaliacaoDetalhe[]>(`/api/cardapios/itens/${itemId}/avaliacoes`)

// ---- Retiradas ----
export const gerarRetiradaApi = (cardapioId: number) =>
  request<NotaRetiradaResponse>(`/api/retiradas/cardapio/${cardapioId}`, { method: 'POST' })

export const buscarRetiradaApi = (id: number) =>
  request<NotaRetiradaResponse>(`/api/retiradas/${id}`)

export const editarItemRetiradaApi = (id: number, itemId: number, quantidade: number) =>
  request<NotaRetiradaResponse>(`/api/retiradas/${id}/itens/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify({ quantidade }),
  })

export const confirmarRetiradaApi = (id: number) =>
  request<NotaRetiradaResponse>(`/api/retiradas/${id}/confirmar`, { method: 'POST' })
