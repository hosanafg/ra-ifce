import React, { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  Search,
} from 'lucide-react'
import AppLayout from '../components/AppLayout'
import { useAuth } from '../contexts/AuthContext'
import {
  buscarRetiradaApi,
  confirmarRetiradaApi,
  editarItemRetiradaApi,
  gerarRetiradaApi,
  listarCardapiosApi,
} from '../services/api'
import type { CardapioResponse, NotaRetiradaResponse } from '../types'

export default function RetiradasPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const initialId = params.get('id') || ''
  const shouldReduceMotion = useReducedMotion() ?? false

  const podeGerenciar = user?.papel === 'ADMIN' || user?.papel === 'NUTRICIONISTA'
  const somenteResumo = !podeGerenciar || params.get('modo') === 'resumo'

  const [cardapios, setCardapios] = useState<CardapioResponse[]>([])
  const [cardapioSelecionado, setCardapioSelecionado] = useState('')
  const [dropdownAberto, setDropdownAberto] = useState(false)
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  const [notaIdBusca, setNotaIdBusca] = useState(initialId)
  const [nota, setNota] = useState<NotaRetiradaResponse | null>(null)
  const [quantidades, setQuantidades] = useState<Record<number, string>>({})
  const [historicoIds, setHistoricoIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem('cozinha_retiradas_ids')
      return raw ? (JSON.parse(raw) as number[]) : []
    } catch {
      return []
    }
  })

  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')
  const [toast, setToast] = useState('')

  const cardapioAtual = cardapios.find(c => String(c.id) === cardapioSelecionado) ?? null

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }

  function registrarHistorico(id: number) {
    setHistoricoIds(prev => {
      const next = prev.includes(id) ? prev : [id, ...prev]
      localStorage.setItem('cozinha_retiradas_ids', JSON.stringify(next))
      return next
    })
  }

  async function carregarNota(id: number) {
    setLoading(true)
    setErro('')
    try {
      const res = await buscarRetiradaApi(id)
      setNota(res)
      const qMap: Record<number, string> = {}
      res.itens.forEach(i => {
        qMap[i.id] = String(i.quantidade)
      })
      setQuantidades(qMap)
      registrarHistorico(res.id)
      setParams(somenteResumo ? { modo: 'resumo', id: String(res.id) } : { id: String(res.id) })
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Nota de retirada não encontrada')
    } finally {
      setLoading(false)
    }
  }

  function carregarCardapios() {
    listarCardapiosApi().then(setCardapios).catch(() => {})
  }

  useEffect(() => {
    carregarCardapios()
    if (initialId) {
      carregarNota(Number(initialId))
    }
  }, [])

  // Fecha o dropdown ao clicar fora ou pressionar Escape
  useEffect(() => {
    if (!dropdownAberto) return
    function handleMouseDown(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownAberto(false)
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setDropdownAberto(false)
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [dropdownAberto])

  async function handleAcaoCardapio(e: React.FormEvent) {
    e.preventDefault()
    if (!cardapioAtual) return

    // Se o cardápio selecionado já possui nota, abre a nota existente
    if (cardapioAtual.notaRetiradaId != null) {
      setNotaIdBusca(String(cardapioAtual.notaRetiradaId))
      await carregarNota(cardapioAtual.notaRetiradaId)
      return
    }

    setLoading(true)
    setErro('')
    try {
      const res = await gerarRetiradaApi(cardapioAtual.id)
      setNota(res)
      const qMap: Record<number, string> = {}
      res.itens.forEach(i => {
        qMap[i.id] = String(i.quantidade)
      })
      setQuantidades(qMap)
      setNotaIdBusca(String(res.id))
      registrarHistorico(res.id)
      setParams({ id: String(res.id) })
      setCardapioSelecionado('')
      carregarCardapios()
      showToast(`Nota de retirada #${res.id} gerada!`)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao gerar nota de retirada')
    } finally {
      setLoading(false)
    }
  }

  async function handleSalvarItem(itemId: number) {
    if (!nota) return
    setErro('')
    try {
      const qtd = Number(quantidades[itemId])
      const res = await editarItemRetiradaApi(nota.id, itemId, qtd)
      setNota(res)
      showToast('Quantidade atualizada!')
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao atualizar item')
    }
  }

  async function handleConfirmar() {
    if (!nota) return
    if (!confirm(`Confirmar baixa PEPS no estoque para a Nota #${nota.id}?`)) return
    setLoading(true)
    setErro('')
    try {
      const res = await confirmarRetiradaApi(nota.id)
      setNota(res)
      carregarCardapios()
      showToast(`Retirada #${res.id} confirmada e baixada do estoque!`)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao confirmar retirada')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <p className="ed-panel-kicker">
            <span aria-hidden="true" className="ed-panel-kicker-line" />
            {somenteResumo ? 'Visualização do resumo' : 'Controle de estoque'}
          </p>
          <h1 className="page-title">
            {somenteResumo ? 'Resumo de Notas de Retirada' : 'Notas de Retirada'}
          </h1>
          <p className="page-subtitle">
            {somenteResumo
              ? 'Consulta somente leitura das notas de retirada geradas a partir dos cardápios'
              : 'Consolidação de ingredientes do cardápio e baixa PEPS no estoque'}
          </p>
        </div>
      </div>

      {erro && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={17} className="alert-icon" />
          <span>{erro}</span>
        </div>
      )}

      <div
        className="grid grid-cols-1 lg:grid-cols-2 gap-3"
        style={{ marginBottom: '1.5rem' }}
      >
        {/* Card 1: Gerar ou visualizar resumo de notas por Cardápio */}
        <section className="ed-panel-card">
          <p className="ed-field-label" style={{ marginBottom: '0.35rem' }}>
            Cardápios semanais
          </p>
          <h2 className="section-title" style={{ marginBottom: '1rem' }}>
            {somenteResumo ? 'Notas de Retirada Emitidas' : 'Gerar de um Cardápio'}
          </h2>

          {!somenteResumo && (
            <form onSubmit={handleAcaoCardapio} className="row-actions" style={{ alignItems: 'stretch' }}>
              <div ref={dropdownRef} className="ed-select-wrap">
                <button
                  type="button"
                  className="ed-select-trigger"
                  aria-haspopup="listbox"
                  aria-expanded={dropdownAberto}
                  onClick={() => setDropdownAberto(prev => !prev)}
                >
                  <span className={cardapioAtual ? '' : 'ed-select-placeholder'} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {cardapioAtual
                      ? `Cardápio #${cardapioAtual.id} — Semana ${cardapioAtual.semanaInicio}`
                      : 'Selecione o cardápio...'}
                  </span>
                  <ChevronDown
                    size={17}
                    aria-hidden="true"
                    style={{
                      flexShrink: 0,
                      color: 'var(--ed-muted)',
                      transform: dropdownAberto ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 180ms ease-out',
                    }}
                  />
                </button>

                <AnimatePresence>
                  {dropdownAberto && (
                    <motion.div
                      role="listbox"
                      aria-label="Selecione o cardápio"
                      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="ed-select-menu"
                    >
                      {cardapios.length === 0 ? (
                        <div
                          style={{
                            padding: '0.75rem 0.85rem',
                            fontSize: '0.86rem',
                            color: 'var(--ed-muted)',
                          }}
                        >
                          Nenhum cardápio cadastrado.
                        </div>
                      ) : (
                        cardapios.map(c => {
                          const jaTemNota = c.notaRetiradaId != null
                          const selecionado = String(c.id) === cardapioSelecionado
                          return (
                            <button
                              key={c.id}
                              type="button"
                              role="option"
                              aria-selected={selecionado}
                              className={`ed-select-option ${selecionado ? 'is-selected' : ''}`}
                              onClick={() => {
                                setCardapioSelecionado(String(c.id))
                                setDropdownAberto(false)
                              }}
                            >
                              <span>
                                Cardápio #{c.id} — Semana {c.semanaInicio}
                              </span>
                              <span
                                className={`ed-chip ${
                                  !jaTemNota
                                    ? 'ed-chip-accent'
                                    : c.statusNotaRetirada === 'RASCUNHO'
                                      ? 'ed-chip-warning'
                                      : ''
                                }`}
                              >
                                {jaTemNota
                                  ? `Nota #${c.notaRetiradaId} · ${c.statusNotaRetirada}`
                                  : 'Disponível'}
                              </span>
                            </button>
                          )
                        })
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="submit"
                className="ed-btn-primary"
                disabled={loading || !cardapioAtual}
              >
                {cardapioAtual?.notaRetiradaId != null ? (
                  <>
                    <ExternalLink size={16} /> Abrir Nota #{cardapioAtual.notaRetiradaId}
                  </>
                ) : (
                  'Gerar Nota'
                )}
              </button>
            </form>
          )}

          {cardapios.some(c => c.notaRetiradaId != null) ? (
            <div style={{ marginTop: somenteResumo ? '0' : '1rem' }}>
              {!somenteResumo && (
                <p
                  className="ed-field-label"
                  style={{ marginBottom: '0.5rem', letterSpacing: '0.1em' }}
                >
                  Cardápios que já possuem nota de retirada
                </p>
              )}
              <div className="row-actions" style={{ gap: '0.45rem' }}>
                {cardapios
                  .filter(c => c.notaRetiradaId != null)
                  .map(c => (
                    <button
                      key={c.id}
                      type="button"
                      className="ed-shortcut-pill"
                      onClick={() => {
                        if (c.notaRetiradaId != null) {
                          setCardapioSelecionado(String(c.id))
                          setNotaIdBusca(String(c.notaRetiradaId))
                          carregarNota(c.notaRetiradaId)
                        }
                      }}
                    >
                      Cardápio #{c.id} → Nota #{c.notaRetiradaId}
                      <span
                        className={`ed-chip ${c.statusNotaRetirada === 'RASCUNHO' ? 'ed-chip-warning' : 'ed-chip-accent'}`}
                      >
                        {c.statusNotaRetirada}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          ) : somenteResumo ? (
            <p className="text-sm" style={{ color: 'var(--ed-muted)' }}>
              Nenhuma nota de retirada emitida até o momento.
            </p>
          ) : null}
        </section>

        {/* Card 2: Consultar Nota por ID */}
        <section className="ed-panel-card">
          <p className="ed-field-label" style={{ marginBottom: '0.35rem' }}>
            Busca direta
          </p>
          <h2 className="section-title" style={{ marginBottom: '1rem' }}>
            Consultar Nota por ID
          </h2>

          <form
            onSubmit={e => {
              e.preventDefault()
              if (notaIdBusca) carregarNota(Number(notaIdBusca))
            }}
            className="row-actions"
            style={{ alignItems: 'stretch' }}
          >
            <input
              type="number"
              min="1"
              className="ed-field-input"
              style={{ flex: 1, backgroundColor: 'var(--ed-surface)' }}
              placeholder="Ex.: 1"
              value={notaIdBusca}
              onChange={e => setNotaIdBusca(e.target.value)}
              required
            />
            <button type="submit" className="ed-action-btn" style={{ height: '44px' }} disabled={loading}>
              <Search size={16} /> Buscar
            </button>
          </form>

          {historicoIds.length > 0 && (
            <div className="row-actions" style={{ marginTop: '1rem', gap: '0.45rem' }}>
              <span className="ed-field-label" style={{ marginRight: '0.15rem' }}>
                Recentes:
              </span>
              {historicoIds.slice(0, 6).map(id => (
                <button
                  key={id}
                  type="button"
                  className="ed-shortcut-pill"
                  onClick={() => {
                    setNotaIdBusca(String(id))
                    carregarNota(id)
                  }}
                >
                  #{id}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Card 3: Detalhes da Nota de Retirada */}
      {nota && (
        <section className="ed-panel-card">
          <div
            className="row-actions"
            style={{ justifyContent: 'space-between', marginBottom: '1.25rem', gap: '1rem' }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.5rem',
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    color: 'var(--ed-ink)',
                  }}
                >
                  Nota de Retirada #{nota.id}
                </h2>
                <span
                  className={`ed-chip ${nota.status === 'RETIRADA' ? 'ed-chip-accent' : 'ed-chip-warning'}`}
                >
                  {nota.status}
                </span>
              </div>
              <p className="page-subtitle" style={{ marginTop: '0.3rem' }}>
                Cardápio #{nota.cardapioId} · Criada em {new Date(nota.criadaEm).toLocaleString('pt-BR')}
                {nota.retiradaEm && ` · Retirada em ${new Date(nota.retiradaEm).toLocaleString('pt-BR')}`}
              </p>
            </div>

            {!somenteResumo && nota.status === 'RASCUNHO' && (
              <button
                type="button"
                className="ed-btn-primary"
                onClick={handleConfirmar}
                disabled={loading}
              >
                <ClipboardCheck size={17} /> Confirmar Retirada (Baixa PEPS)
              </button>
            )}
          </div>

          <div className="table-wrap" style={{ backgroundColor: 'var(--ed-surface)' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Alimento</th>
                  <th>Unidade</th>
                  <th>Quantidade</th>
                  {!somenteResumo && nota.status === 'RASCUNHO' && <th>Ajustar</th>}
                </tr>
              </thead>
              <tbody>
                {nota.itens.map(item => (
                  <tr key={item.id}>
                    <td><strong>{item.alimento}</strong></td>
                    <td>{item.unidade}</td>
                    <td>
                      {!somenteResumo && nota.status === 'RASCUNHO' ? (
                        <input
                          type="number"
                          step="0.001"
                          min="0"
                          className="ed-field-input"
                          style={{ width: '130px', height: '38px' }}
                          value={quantidades[item.id] ?? item.quantidade}
                          onChange={e =>
                            setQuantidades(prev => ({ ...prev, [item.id]: e.target.value }))
                          }
                        />
                      ) : (
                        item.quantidade
                      )}
                    </td>
                    {!somenteResumo && nota.status === 'RASCUNHO' && (
                      <td>
                        <button
                          type="button"
                          className="ed-action-btn"
                          style={{ height: '38px', padding: '0 0.9rem' }}
                          onClick={() => handleSalvarItem(item.id)}
                        >
                          Salvar qtd
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {toast && (
        <div className="toast">
          <CheckCircle2 size={18} />
          <span>{toast}</span>
        </div>
      )}
    </AppLayout>
  )
}
