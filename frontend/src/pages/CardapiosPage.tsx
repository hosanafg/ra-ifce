import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ClipboardList,
  Pencil,
  Plus,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import AppLayout from '../components/AppLayout'
import { useAuth } from '../contexts/AuthContext'
import {
  avaliacoesCardapioApi,
  avaliacoesItemApi,
  excluirCardapioApi,
  gerarRetiradaApi,
  listarCardapiosApi,
} from '../services/api'
import type { AvaliacaoDetalhe, CardapioResponse, ResumoAvaliacao } from '../types'

function addDaysIso(baseIso: string, offset: number): string {
  const [y, m, d] = baseIso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + offset))
  return dt.toISOString().slice(0, 10)
}

function formatDateBr(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export default function CardapiosPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const shouldReduceMotion = useReducedMotion() ?? false
  const isNutri = user?.papel === 'NUTRICIONISTA' || user?.papel === 'ADMIN'

  const [cardapios, setCardapios] = useState<CardapioResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [toast, setToast] = useState('')

  // Modal escolher início da semana -> redireciona para tela de 7 dias (/cardapios/novo)
  const [modalSemana, setModalSemana] = useState(false)
  const [semanaInicio, setSemanaInicio] = useState(() => new Date().toISOString().slice(0, 10))

  // Modal Avaliações (resumo + notas individuais)
  const [avaliacoes, setAvaliacoes] = useState<{
    cardapioId: number
    lista: ResumoAvaliacao[]
  } | null>(null)
  const [carregandoAvaliacoes, setCarregandoAvaliacoes] = useState(false)
  const [erroAvaliacoes, setErroAvaliacoes] = useState('')
  const [itemExpandidoId, setItemExpandidoId] = useState<number | null>(null)
  const [detalhesPorItem, setDetalhesPorItem] = useState<Record<number, AvaliacaoDetalhe[]>>({})
  const [carregandoDetalheId, setCarregandoDetalheId] = useState<number | null>(null)

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }

  async function carregar() {
    setLoading(true)
    setErro('')
    try {
      const c = await listarCardapiosApi()
      setCardapios(c)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao carregar cardápios')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  useEffect(() => {
    if (!modalSemana && !avaliacoes) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setModalSemana(false)
        setAvaliacoes(null)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [modalSemana, avaliacoes])

  useEffect(() => {
    const state = location.state as { toast?: string } | null
    if (state?.toast) {
      showToast(state.toast)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  function handleAvancarNovaSemana(e: React.FormEvent) {
    e.preventDefault()
    if (!semanaInicio) return
    setModalSemana(false)
    navigate(`/cardapios/novo?inicio=${encodeURIComponent(semanaInicio)}`)
  }

  async function handleVerAvaliacoes(cardapioId: number) {
    setErro('')
    setErroAvaliacoes('')
    setItemExpandidoId(null)
    setDetalhesPorItem({})
    setCarregandoAvaliacoes(true)
    setAvaliacoes({ cardapioId, lista: [] })
    try {
      const lista = await avaliacoesCardapioApi(cardapioId)
      setAvaliacoes({ cardapioId, lista })
    } catch (err) {
      setErroAvaliacoes(err instanceof Error ? err.message : 'Erro ao carregar avaliações')
    } finally {
      setCarregandoAvaliacoes(false)
    }
  }

  async function handleToggleDetalhesItem(itemCardapioId: number) {
    if (itemExpandidoId === itemCardapioId) {
      setItemExpandidoId(null)
      return
    }
    setItemExpandidoId(itemCardapioId)
    if (detalhesPorItem[itemCardapioId]) return

    setCarregandoDetalheId(itemCardapioId)
    setErroAvaliacoes('')
    try {
      const detalhes = await avaliacoesItemApi(itemCardapioId)
      setDetalhesPorItem(prev => ({ ...prev, [itemCardapioId]: detalhes }))
    } catch (err) {
      setErroAvaliacoes(
        err instanceof Error ? err.message : 'Erro ao carregar avaliações individuais do prato'
      )
    } finally {
      setCarregandoDetalheId(null)
    }
  }

  async function handleGerarRetirada(cardapioId: number) {
    setErro('')
    try {
      const nota = await gerarRetiradaApi(cardapioId)
      const histRaw = localStorage.getItem('cozinha_retiradas_ids')
      const hist: number[] = histRaw ? (JSON.parse(histRaw) as number[]) : []
      if (!hist.includes(nota.id)) {
        localStorage.setItem('cozinha_retiradas_ids', JSON.stringify([nota.id, ...hist]))
      }
      navigate(`/retiradas?id=${nota.id}`)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao gerar nota de retirada')
    }
  }

  async function handleExcluirCardapio(c: CardapioResponse) {
    if (!confirm(`Deseja realmente excluir o Cardápio #${c.id} (Semana de ${formatDateBr(c.semanaInicio)})?`)) {
      return
    }
    setErro('')
    try {
      await excluirCardapioApi(c.id)
      await carregar()
      showToast(`Cardápio #${c.id} excluído com sucesso!`)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao excluir cardápio')
    }
  }

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <p className="ed-panel-kicker">
            <span aria-hidden="true" className="ed-panel-kicker-line" />
            Planejamento semanal
          </p>
          <h1 className="page-title">Cardápios Semanais</h1>
          <p className="page-subtitle">
            Planejamento semanal validado contra o estoque atual, status de retirada e avaliações
          </p>
        </div>
        {isNutri && (
          <button
            type="button"
            className="ed-btn-primary"
            onClick={() => setModalSemana(true)}
          >
            <Plus size={17} /> Novo Cardápio
          </button>
        )}
      </div>

      {erro && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={17} className="alert-icon" />
          <span>{erro}</span>
        </div>
      )}

      {loading ? (
        <div className="ed-panel-card empty-state">Carregando cardápios...</div>
      ) : cardapios.length === 0 ? (
        <div className="ed-panel-card empty-state">Nenhum cardápio cadastrado ainda.</div>
      ) : (
        <div className="flex flex-col gap-3">
          {cardapios.map(c => {
            const temNota = c.notaRetiradaId != null
            const notaConfirmada = c.statusNotaRetirada === 'RETIRADA'
            return (
              <article key={c.id} className="ed-panel-card">
                <div className="row-actions" style={{ justifyContent: 'space-between', marginBottom: '1rem', gap: '1rem' }}>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        className="w-9 h-9 rounded-[10px] inline-flex items-center justify-center shrink-0"
                        style={{ backgroundColor: 'var(--ed-chip-bg)', color: 'var(--ed-ink)' }}
                      >
                        <CalendarDays size={17} strokeWidth={1.8} aria-hidden="true" />
                      </span>
                      <h2
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '1.35rem',
                          fontWeight: 600,
                          letterSpacing: '-0.02em',
                          color: 'var(--ed-ink)',
                        }}
                      >
                        Cardápio #{c.id} — Semana de {formatDateBr(c.semanaInicio)}
                      </h2>
                      {temNota ? (
                        <span className={`ed-chip ${notaConfirmada ? 'ed-chip-accent' : 'ed-chip-warning'}`}>
                          <ClipboardCheck size={12} />
                          Nota #{c.notaRetiradaId} · {notaConfirmada ? 'Retirada confirmada' : 'Rascunho'}
                        </span>
                      ) : (
                        <span className="ed-chip">Sem nota de retirada</span>
                      )}
                    </div>
                    <p className="page-subtitle" style={{ marginTop: '0.35rem' }}>
                      Criado por: {c.criadoPor || '—'} · {formatDateBr(c.semanaInicio)} até{' '}
                      {formatDateBr(addDaysIso(c.semanaInicio, 6))}
                    </p>
                  </div>

                  <div className="row-actions" style={{ gap: '0.45rem' }}>
                    {isNutri && (
                      <>
                        <button
                          type="button"
                          className="ed-icon-btn"
                          disabled={notaConfirmada}
                          style={notaConfirmada ? { opacity: 0.4, cursor: 'not-allowed' } : undefined}
                          onClick={() => navigate(`/cardapios/novo?editar=${c.id}`)}
                          aria-label={`Editar Cardápio #${c.id}`}
                          title={
                            notaConfirmada
                              ? 'Não é possível editar um cardápio com retirada confirmada'
                              : 'Editar cardápio'
                          }
                        >
                          <Pencil size={15} strokeWidth={1.8} />
                        </button>
                        <button
                          type="button"
                          className="ed-icon-btn ed-icon-btn-danger"
                          disabled={notaConfirmada}
                          style={notaConfirmada ? { opacity: 0.4, cursor: 'not-allowed' } : undefined}
                          onClick={() => handleExcluirCardapio(c)}
                          aria-label={`Excluir Cardápio #${c.id}`}
                          title={
                            notaConfirmada
                              ? 'Não é possível excluir um cardápio com retirada confirmada'
                              : 'Excluir cardápio'
                          }
                        >
                          <Trash2 size={15} strokeWidth={1.8} />
                        </button>
                        <button
                          type="button"
                          className="ed-action-btn"
                          style={{ height: '38px', padding: '0 0.9rem' }}
                          onClick={() => handleVerAvaliacoes(c.id)}
                        >
                          <Star size={15} /> Avaliações
                        </button>
                      </>
                    )}
                    {temNota ? (
                      <button
                        type="button"
                        className="ed-action-btn"
                        style={{ height: '38px', padding: '0 0.9rem' }}
                        onClick={() =>
                          navigate(
                            isNutri
                              ? `/retiradas?id=${c.notaRetiradaId}`
                              : `/retiradas?modo=resumo&id=${c.notaRetiradaId}`
                          )
                        }
                      >
                        <ClipboardCheck size={15} /> Ver Nota #{c.notaRetiradaId}
                      </button>
                    ) : isNutri ? (
                      <button
                        type="button"
                        className="ed-btn-primary"
                        style={{ height: '38px', padding: '0 1rem', fontSize: '0.85rem' }}
                        onClick={() => handleGerarRetirada(c.id)}
                      >
                        <ClipboardList size={15} /> Gerar Nota de Retirada
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="table-wrap" style={{ backgroundColor: 'var(--ed-surface)' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Data</th>
                        <th>Prato</th>
                        <th>Peso Programado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {c.itens.map(item => (
                        <tr key={item.id}>
                          <td>{formatDateBr(item.dia)}</td>
                          <td>
                            <div className="row-actions" style={{ gap: '0.45rem' }}>
                              <strong>{item.prato}</strong>
                              {item.categoria && (
                                <span className="ed-chip ed-chip-accent">
                                  <Tag size={11} /> {item.categoria}
                                </span>
                              )}
                            </div>
                          </td>
                          <td>{item.pesoKg} kg</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <AnimatePresence>
        {modalSemana && (
          <motion.div
            key="modal-semana-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="ed-modal-backdrop"
            onClick={e => {
              if (e.target === e.currentTarget) setModalSemana(false)
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-semana-titulo"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="ed-modal-panel"
              style={{ maxWidth: '460px' }}
            >
              <div className="ed-modal-header">
                <div>
                  <p className="ed-modal-kicker">Novo cardápio</p>
                  <h3 id="modal-semana-titulo" className="ed-modal-title">
                    Escolher Início da Semana
                  </h3>
                </div>
                <button
                  type="button"
                  className="ed-modal-close"
                  onClick={() => setModalSemana(false)}
                  aria-label="Fechar modal"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleAvancarNovaSemana} className="form-stack">
                <p className="text-sm leading-relaxed" style={{ color: 'var(--ed-muted)' }}>
                  Selecione o primeiro dia da semana. Na próxima tela serão abertos{' '}
                  <strong style={{ color: 'var(--ed-ink)' }}>7 espaços de dias</strong> para você montar o cardápio.
                </p>

                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="inicio-semana-modal">
                    Data de início da semana
                  </label>
                  <input
                    id="inicio-semana-modal"
                    type="date"
                    className="ed-field-input"
                    value={semanaInicio}
                    onChange={e => setSemanaInicio(e.target.value)}
                    required
                  />
                  {semanaInicio && (
                    <span className="ed-field-hint">
                      Período de 7 dias: <strong>{formatDateBr(semanaInicio)}</strong> até{' '}
                      <strong>{formatDateBr(addDaysIso(semanaInicio, 6))}</strong>
                    </span>
                  )}
                </div>

                <div className="ed-modal-footer">
                  <button
                    type="button"
                    className="ed-btn-ghost"
                    onClick={() => setModalSemana(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="ed-btn-primary">
                    Montar os 7 dias <ArrowRight size={16} />
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {avaliacoes && (
          <motion.div
            key="modal-avaliacoes-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="ed-modal-backdrop"
            onClick={e => {
              if (e.target === e.currentTarget) setAvaliacoes(null)
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-avaliacoes-cardapio-titulo"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="ed-modal-panel"
              style={{ maxWidth: '680px' }}
            >
              <div className="ed-modal-header">
                <div>
                  <p className="ed-modal-kicker">Retorno do público</p>
                  <h3 id="modal-avaliacoes-cardapio-titulo" className="ed-modal-title">
                    Avaliações — Cardápio #{avaliacoes.cardapioId}
                  </h3>
                </div>
                <button
                  type="button"
                  className="ed-modal-close"
                  onClick={() => setAvaliacoes(null)}
                  aria-label="Fechar modal"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              {erroAvaliacoes && (
                <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                  <AlertCircle size={17} className="alert-icon" />
                  <span>{erroAvaliacoes}</span>
                </div>
              )}

              {carregandoAvaliacoes ? (
                <div className="empty-state">Carregando avaliações...</div>
              ) : avaliacoes.lista.length === 0 ? (
                <div className="empty-state">Nenhum prato encontrado neste cardápio.</div>
              ) : (
                <div className="table-wrap" style={{ backgroundColor: 'var(--ed-card)' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Dia</th>
                        <th>Prato</th>
                        <th>Média</th>
                        <th>Avaliações</th>
                        <th>Detalhes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {avaliacoes.lista.map(av => {
                        const expandido = itemExpandidoId === av.itemCardapioId
                        const detalhes = detalhesPorItem[av.itemCardapioId]
                        const temNotas = av.totalAvaliacoes > 0 && av.media != null
                        return (
                          <React.Fragment key={av.itemCardapioId}>
                            <tr>
                              <td>{formatDateBr(av.dia)}</td>
                              <td><strong>{av.prato}</strong></td>
                              <td>
                                {temNotas ? (
                                  <span className="ed-chip ed-chip-accent">
                                    <Star size={12} fill="currentColor" /> {Number(av.media).toFixed(1)}
                                  </span>
                                ) : (
                                  <span className="ed-chip">Sem notas</span>
                                )}
                              </td>
                              <td>{av.totalAvaliacoes}</td>
                              <td>
                                <button
                                  type="button"
                                  className="ed-action-btn"
                                  style={{ height: '34px', padding: '0 0.75rem', fontSize: '0.8rem' }}
                                  disabled={av.totalAvaliacoes === 0}
                                  onClick={() => handleToggleDetalhesItem(av.itemCardapioId)}
                                >
                                  {expandido ? (
                                    <>
                                      Ocultar <ChevronUp size={14} />
                                    </>
                                  ) : (
                                    <>
                                      Ver notas <ChevronDown size={14} />
                                    </>
                                  )}
                                </button>
                              </td>
                            </tr>

                            {expandido && (
                              <tr>
                                <td colSpan={5} style={{ background: 'var(--ed-surface)' }}>
                                  {carregandoDetalheId === av.itemCardapioId ? (
                                    <div style={{ padding: '0.5rem', color: 'var(--ed-muted)' }}>
                                      Carregando notas individuais...
                                    </div>
                                  ) : !detalhes || detalhes.length === 0 ? (
                                    <div style={{ padding: '0.5rem', color: 'var(--ed-muted)' }}>
                                      Nenhuma avaliação registrada para este prato.
                                    </div>
                                  ) : (
                                    <div className="form-stack" style={{ gap: '0.45rem', padding: '0.35rem 0' }}>
                                      {detalhes.map(d => (
                                        <div key={d.id} className="ed-group-row">
                                          <div>
                                            <strong>{d.nomeAvaliador}</strong>
                                            <span
                                              style={{
                                                marginLeft: '0.6rem',
                                                fontSize: '0.78rem',
                                                color: 'var(--ed-muted)',
                                              }}
                                            >
                                              {d.criadaEm
                                                ? new Date(d.criadaEm).toLocaleString('pt-BR')
                                                : ''}
                                            </span>
                                          </div>
                                          <span className="ed-chip ed-chip-accent">
                                            <Star size={12} fill="currentColor" /> {d.nota}/5
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {toast && (
        <div className="toast">
          <CheckCircle2 size={18} />
          <span>{toast}</span>
        </div>
      )}
    </AppLayout>
  )
}
