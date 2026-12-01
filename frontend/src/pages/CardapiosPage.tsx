import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ClipboardList,
  Plus,
  Star,
  Tag,
  X,
} from 'lucide-react'
import AppLayout from '../components/AppLayout'
import { useAuth } from '../contexts/AuthContext'
import {
  avaliacoesCardapioApi,
  avaliacoesItemApi,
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
  const isNutri = user?.papel === 'NUTRICIONISTA' || user?.papel === 'ADMIN'
  const isEstoquista = user?.papel === 'ESTOQUISTA' || user?.papel === 'ADMIN'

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

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Cardápios Semanais</h1>
          <p className="page-subtitle">
            Planejamento semanal validado contra o estoque atual, status de retirada e avaliações
          </p>
        </div>
        {isNutri && (
          <button
            type="button"
            className="btn btn-primary"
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
        <div className="card empty-state">Carregando cardápios...</div>
      ) : cardapios.length === 0 ? (
        <div className="card empty-state">Nenhum cardápio cadastrado ainda.</div>
      ) : (
        <div className="form-stack">
          {cardapios.map(c => {
            const temNota = c.notaRetiradaId != null
            const notaConfirmada = c.statusNotaRetirada === 'RETIRADA'
            return (
              <div key={c.id} className="card">
                <div className="row-actions" style={{ justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <div>
                    <h2
                      style={{
                        fontSize: 'var(--font-size-xl)',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <CalendarDays size={19} color="var(--accent)" />
                      Cardápio #{c.id} — Semana de {formatDateBr(c.semanaInicio)}
                      {temNota ? (
                        <span className={`badge ${notaConfirmada ? '' : 'badge-warning'}`}>
                          <ClipboardCheck size={12} />
                          Nota #{c.notaRetiradaId} · {notaConfirmada ? 'Retirada confirmada' : 'Rascunho'}
                        </span>
                      ) : (
                        <span className="badge badge-muted">Sem nota de retirada</span>
                      )}
                    </h2>
                    <p className="page-subtitle">
                      Criado por: {c.criadoPor || '—'} · {formatDateBr(c.semanaInicio)} até{' '}
                      {formatDateBr(addDaysIso(c.semanaInicio, 6))}
                    </p>
                  </div>

                  <div className="row-actions">
                    {isNutri && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleVerAvaliacoes(c.id)}
                      >
                        <Star size={15} /> Avaliações
                      </button>
                    )}
                    {isEstoquista &&
                      (temNota ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => navigate(`/retiradas?id=${c.notaRetiradaId}`)}
                        >
                          <ClipboardCheck size={15} /> Ver Nota #{c.notaRetiradaId}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleGerarRetirada(c.id)}
                        >
                          <ClipboardList size={15} /> Gerar Nota de Retirada
                        </button>
                      ))}
                  </div>
                </div>

                <div className="table-wrap">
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
                            <div className="row-actions" style={{ gap: '0.4rem' }}>
                              <strong>{item.prato}</strong>
                              {item.categoria && (
                                <span className="badge">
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
              </div>
            )
          })}
        </div>
      )}

      {modalSemana && (
        <div className="modal-backdrop" onClick={() => setModalSemana(false)}>
          <div className="modal-card" style={{ maxWidth: '460px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Escolher Início da Semana</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalSemana(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAvancarNovaSemana} className="form-stack">
              <p className="page-subtitle">
                Selecione o primeiro dia da semana. Na próxima tela serão abertos <strong>7 espaços de dias</strong> para você montar o cardápio.
              </p>

              <div className="field">
                <label className="field-label" htmlFor="inicio-semana-modal">Data de início da semana</label>
                <input
                  id="inicio-semana-modal"
                  type="date"
                  className="field-input"
                  value={semanaInicio}
                  onChange={e => setSemanaInicio(e.target.value)}
                  required
                />
                {semanaInicio && (
                  <span className="field-hint">
                    Período de 7 dias: <strong>{formatDateBr(semanaInicio)}</strong> até{' '}
                    <strong>{formatDateBr(addDaysIso(semanaInicio, 6))}</strong>
                  </span>
                )}
              </div>

              <div className="row-actions" style={{ justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setModalSemana(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Montar os 7 dias <ArrowRight size={16} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {avaliacoes && (
        <div className="modal-backdrop" onClick={() => setAvaliacoes(null)}>
          <div className="modal-card" style={{ maxWidth: '680px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Avaliações — Cardápio #{avaliacoes.cardapioId}</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAvaliacoes(null)}>
                <X size={18} />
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
              <div className="table-wrap">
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
                                <span className="badge">
                                  <Star size={12} fill="currentColor" /> {Number(av.media).toFixed(1)}
                                </span>
                              ) : (
                                <span className="badge badge-muted">Sem notas</span>
                              )}
                            </td>
                            <td>{av.totalAvaliacoes}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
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
                              <td colSpan={5} style={{ background: 'var(--bg-surface-alt)' }}>
                                {carregandoDetalheId === av.itemCardapioId ? (
                                  <div style={{ padding: '0.5rem', color: 'var(--text-muted)' }}>
                                    Carregando notas individuais...
                                  </div>
                                ) : !detalhes || detalhes.length === 0 ? (
                                  <div style={{ padding: '0.5rem', color: 'var(--text-muted)' }}>
                                    Nenhuma avaliação registrada para este prato.
                                  </div>
                                ) : (
                                  <div className="form-stack" style={{ gap: '0.45rem', padding: '0.35rem 0' }}>
                                    {detalhes.map(d => (
                                      <div
                                        key={d.id}
                                        className="row-actions"
                                        style={{
                                          justifyContent: 'space-between',
                                          padding: '0.45rem 0.7rem',
                                          borderRadius: 'var(--radius-sm)',
                                          background: 'var(--bg-surface)',
                                          border: '1px solid var(--border-default)',
                                        }}
                                      >
                                        <div>
                                          <strong>{d.nomeAvaliador}</strong>
                                          <span
                                            style={{
                                              marginLeft: '0.6rem',
                                              fontSize: '0.78rem',
                                              color: 'var(--text-muted)',
                                            }}
                                          >
                                            {d.criadaEm
                                              ? new Date(d.criadaEm).toLocaleString('pt-BR')
                                              : ''}
                                          </span>
                                        </div>
                                        <span className="badge">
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
          </div>
        </div>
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
