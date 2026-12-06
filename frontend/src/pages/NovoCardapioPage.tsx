import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Lock,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import AppLayout from '../components/AppLayout'
import {
  atualizarCardapioApi,
  buscarCardapioApi,
  criarCardapioApi,
  listarPratosApi,
} from '../services/api'
import type { PratoResponse } from '../types'

interface PratoDiaForm {
  pratoId: string
  pesoKg: string
}

function toLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function addDaysIso(baseIso: string, offset: number): string {
  const [y, m, d] = baseIso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + offset))
  return dt.toISOString().slice(0, 10)
}

function formatDayInfo(iso: string): { weekday: string; dateBr: string; isWeekend: boolean } {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0))
  const dayOfWeek = dt.getUTCDay() // 0 = Domingo, 6 = Sábado
  const weekdayRaw = dt.toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' })
  const weekday = weekdayRaw.charAt(0).toUpperCase() + weekdayRaw.slice(1)
  const dateBr = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`
  return {
    weekday,
    dateBr,
    isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
  }
}

export default function NovoCardapioPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()

  const editarParam = params.get('editar')
  const editarId = editarParam && /^\d+$/.test(editarParam) ? Number(editarParam) : null

  const inicioParam = params.get('inicio') || ''
  const [semanaInicio, setSemanaInicio] = useState(() =>
    /^\d{4}-\d{2}-\d{2}$/.test(inicioParam) ? inicioParam : toLocalIsoDate()
  )
  const [permitirFimDeSemana, setPermitirFimDeSemana] = useState(false)
  const [pratos, setPratos] = useState<PratoResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  // 7 espaços (índices 0..6 correspondentes aos 7 dias a partir de semanaInicio)
  const [diasItens, setDiasItens] = useState<PratoDiaForm[][]>(() =>
    Array.from({ length: 7 }, () => [])
  )

  useEffect(() => {
    if (!editarId && /^\d{4}-\d{2}-\d{2}$/.test(inicioParam) && inicioParam !== semanaInicio) {
      setSemanaInicio(inicioParam)
    }
  }, [inicioParam, editarId])

  useEffect(() => {
    setLoading(true)
    setErro('')
    const tasks: Promise<unknown>[] = [listarPratosApi().then(setPratos)]
    if (editarId != null) {
      tasks.push(
        buscarCardapioApi(editarId).then(cardapio => {
          const base = cardapio.semanaInicio
          setSemanaInicio(base)
          const diasIso = Array.from({ length: 7 }, (_, idx) => addDaysIso(base, idx))
          const buckets: PratoDiaForm[][] = Array.from({ length: 7 }, () => [])
          let temFimDeSemana = false

          for (const item of cardapio.itens) {
            const diaIdx = diasIso.indexOf(item.dia)
            if (diaIdx >= 0) {
              buckets[diaIdx].push({
                pratoId: String(item.pratoId),
                pesoKg: String(item.pesoKg),
              })
              if (formatDayInfo(item.dia).isWeekend) {
                temFimDeSemana = true
              }
            }
          }
          setDiasItens(buckets)
          if (temFimDeSemana) setPermitirFimDeSemana(true)
        })
      )
    }
    Promise.all(tasks)
      .catch(err => setErro(err instanceof Error ? err.message : 'Erro ao carregar dados do cardápio'))
      .finally(() => setLoading(false))
  }, [editarId])

  const diasDaSemana = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(semanaInicio)) return []
    return Array.from({ length: 7 }, (_, idx) => {
      const iso = addDaysIso(semanaInicio, idx)
      const { weekday, dateBr, isWeekend } = formatDayInfo(iso)
      return { idx, iso, weekday, dateBr, isWeekend }
    })
  }, [semanaInicio])

  const pratosPorId = useMemo(() => {
    const map = new Map<number, PratoResponse>()
    pratos.forEach(p => map.set(p.id, p))
    return map
  }, [pratos])

  // Contabiliza apenas os dias habilitados
  const { totalPratos, totalKg } = useMemo(() => {
    let count = 0
    let kg = 0
    diasDaSemana.forEach(dia => {
      if (dia.isWeekend && !permitirFimDeSemana) return
      const lista = diasItens[dia.idx] ?? []
      count += lista.length
      kg += lista.reduce((s, it) => s + (Number(it.pesoKg) || 0), 0)
    })
    return { totalPratos: count, totalKg: kg }
  }, [diasDaSemana, diasItens, permitirFimDeSemana])

  function handleMudarSemana(novaData: string) {
    setSemanaInicio(novaData)
    if (novaData) {
      setParams({ inicio: novaData }, { replace: true })
    }
  }

  function handleToggleFimDeSemana(habilitar: boolean) {
    setPermitirFimDeSemana(habilitar)
    if (!habilitar) {
      setDiasItens(prev =>
        prev.map((lista, idx) => (diasDaSemana[idx]?.isWeekend ? [] : lista))
      )
    }
  }

  function adicionarPratoNoDia(diaIdx: number) {
    const dia = diasDaSemana[diaIdx]
    if (!dia || (dia.isWeekend && !permitirFimDeSemana)) return
    setDiasItens(prev =>
      prev.map((lista, i) => (i === diaIdx ? [...lista, { pratoId: '', pesoKg: '10' }] : lista))
    )
  }

  function atualizarItem(diaIdx: number, itemIdx: number, campo: keyof PratoDiaForm, valor: string) {
    setDiasItens(prev =>
      prev.map((lista, i) =>
        i === diaIdx
          ? lista.map((it, j) => (j === itemIdx ? { ...it, [campo]: valor } : it))
          : lista
      )
    )
  }

  function removerItem(diaIdx: number, itemIdx: number) {
    setDiasItens(prev =>
      prev.map((lista, i) => (i === diaIdx ? lista.filter((_, j) => j !== itemIdx) : lista))
    )
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')

    if (diasDaSemana.length !== 7) {
      setErro('Informe uma data válida de início da semana.')
      return
    }

    const itensPayload: { pratoId: number; dia: string; pesoKg: number }[] = []
    for (let i = 0; i < 7; i++) {
      const dia = diasDaSemana[i]
      if (dia.isWeekend && !permitirFimDeSemana) continue

      const pratosNoDia = new Set<number>()
      for (const item of diasItens[i]) {
        if (!item.pratoId) {
          setErro(`Selecione o prato em todos os espaços adicionados (${dia.weekday}).`)
          window.scrollTo({ top: 0, behavior: 'smooth' })
          return
        }
        const pratoIdNum = Number(item.pratoId)
        if (pratosNoDia.has(pratoIdNum)) {
          const nomePrato = pratosPorId.get(pratoIdNum)?.nome ?? `#${pratoIdNum}`
          setErro(`O prato "${nomePrato}" foi adicionado mais de uma vez em ${dia.weekday}.`)
          window.scrollTo({ top: 0, behavior: 'smooth' })
          return
        }
        pratosNoDia.add(pratoIdNum)

        const peso = Number(item.pesoKg)
        if (!Number.isFinite(peso) || peso <= 0) {
          setErro(`Informe um peso (kg) positivo em ${dia.weekday}.`)
          window.scrollTo({ top: 0, behavior: 'smooth' })
          return
        }
        itensPayload.push({
          pratoId: pratoIdNum,
          dia: dia.iso,
          pesoKg: Number(peso.toFixed(3)),
        })
      }
    }

    if (itensPayload.length === 0) {
      setErro('Adicione pelo menos um prato em um dia útil da semana antes de salvar.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setSalvando(true)
    try {
      if (editarId != null) {
        await atualizarCardapioApi(editarId, {
          semanaInicio,
          itens: itensPayload,
        })
        navigate('/cardapios', { state: { toast: `Cardápio #${editarId} atualizado com sucesso!` } })
      } else {
        await criarCardapioApi({
          semanaInicio,
          itens: itensPayload,
        })
        navigate('/cardapios', { state: { toast: 'Cardápio semanal criado com sucesso!' } })
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar cardápio')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSalvando(false)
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
          <h1 className="page-title">
            {editarId != null ? `Editar Cardápio #${editarId}` : 'Montar Cardápio Semanal'}
          </h1>
          <p className="page-subtitle">
            {diasDaSemana.length === 7
              ? `Semana de ${diasDaSemana[0].dateBr} a ${diasDaSemana[6].dateBr} — distribua os pratos nos dias úteis abaixo`
              : 'Escolha o início da semana e distribua os pratos'}
          </p>
        </div>
        <div className="row-actions">
          <Link to="/cardapios" className="ed-action-btn">
            <ArrowLeft size={16} /> Voltar para Cardápios
          </Link>
        </div>
      </div>

      {erro && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={17} className="alert-icon" />
          <span>{erro}</span>
        </div>
      )}

      <form onSubmit={handleSalvar} className="form-stack" style={{ gap: '1.25rem' }}>
        <section className="ed-panel-card">
          <div className="row-actions" style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem' }}>
            <div className="row-actions" style={{ alignItems: 'flex-end', gap: '1rem' }}>
              <div className="ed-field" style={{ minWidth: '220px' }}>
                <label
                  className="ed-field-label"
                  htmlFor="semana-inicio-input"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  <CalendarDays size={13} /> Início da semana (Dia 1)
                </label>
                <input
                  id="semana-inicio-input"
                  type="date"
                  className="ed-field-input"
                  style={{ backgroundColor: 'var(--ed-surface)' }}
                  value={semanaInicio}
                  onChange={e => handleMudarSemana(e.target.value)}
                  required
                />
              </div>

              <label className="ed-check-row" style={{ height: '44px', padding: '0 0.9rem' }}>
                <input
                  type="checkbox"
                  checked={permitirFimDeSemana}
                  onChange={e => handleToggleFimDeSemana(e.target.checked)}
                />
                <span className="ed-check-label" style={{ fontSize: '0.84rem' }}>
                  Liberar sábado e domingo
                </span>
              </label>
            </div>

            <div className="row-actions" style={{ gap: '0.45rem' }}>
              <span className="ed-chip ed-chip-accent">{totalPratos} prato(s) na semana</span>
              <span className="ed-chip">Total: {Number(totalKg.toFixed(2))} kg</span>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="ed-panel-card empty-state">Carregando lista de pratos...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {diasDaSemana.map(dia => {
              const bloqueado = dia.isWeekend && !permitirFimDeSemana
              const lista = diasItens[dia.idx] ?? []
              const idsSelecionadosNoDia = new Set(lista.map(it => it.pratoId).filter(Boolean))

              return (
                <article
                  key={dia.iso}
                  className="ed-panel-card flex flex-col gap-3"
                  style={{
                    opacity: bloqueado ? 0.55 : 1,
                    cursor: bloqueado ? 'not-allowed' : 'default',
                  }}
                >
                  <div className="row-actions" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <p className="ed-field-label">
                        Dia {dia.idx + 1} · {dia.dateBr}
                      </p>
                      <h2
                        className="text-lg font-semibold tracking-[-0.02em] mt-0.5"
                        style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}
                      >
                        {dia.weekday}
                      </h2>
                    </div>

                    {bloqueado ? (
                      <span className="ed-chip">
                        <Lock size={11} /> Sem funcionamento
                      </span>
                    ) : (
                      <span className={`ed-chip ${lista.length > 0 ? 'ed-chip-accent' : ''}`}>
                        {lista.length} prato(s)
                      </span>
                    )}
                  </div>

                  {bloqueado ? (
                    <div
                      className="rounded-[12px] p-5 text-center text-xs leading-relaxed my-auto"
                      style={{ backgroundColor: 'var(--ed-chip-bg)', color: 'var(--ed-muted)' }}
                    >
                      Sábados e domingos ficam bloqueados por padrão. Marque{' '}
                      <strong>Liberar sábado e domingo</strong> acima caso haja funcionamento excepcional.
                    </div>
                  ) : lista.length === 0 ? (
                    <div
                      className="rounded-[12px] p-5 text-center text-sm"
                      style={{ backgroundColor: 'var(--ed-chip-bg)', color: 'var(--ed-muted)' }}
                    >
                      Nenhum prato adicionado neste dia.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      {lista.map((item, itemIdx) => {
                        const pratoObj = item.pratoId ? pratosPorId.get(Number(item.pratoId)) : undefined
                        const rend = pratoObj?.receita?.rendimentoPorcoes
                        const porcoesEstimadas =
                          rend && Number(item.pesoKg) > 0 ? Math.round(rend * Number(item.pesoKg)) : null
                        return (
                          <div
                            key={itemIdx}
                            className="rounded-[12px] p-3 flex flex-col gap-2.5"
                            style={{ backgroundColor: 'var(--ed-surface)' }}
                          >
                            <div className="row-actions" style={{ alignItems: 'center', gap: '0.45rem' }}>
                              <select
                                className="ed-field-input"
                                style={{ flex: 1, minWidth: '150px', height: '40px' }}
                                value={item.pratoId}
                                onChange={e => atualizarItem(dia.idx, itemIdx, 'pratoId', e.target.value)}
                                required
                              >
                                <option value="">Selecione o prato...</option>
                                {pratos.map(pr => {
                                  const jaUsado =
                                    idsSelecionadosNoDia.has(String(pr.id)) &&
                                    item.pratoId !== String(pr.id)
                                  return (
                                    <option key={pr.id} value={pr.id} disabled={jaUsado}>
                                      {pr.nome}
                                      {pr.categoria ? ` [${pr.categoria}]` : ''}
                                      {jaUsado ? ' (já adicionado)' : ''}
                                    </option>
                                  )
                                })}
                              </select>

                              <button
                                type="button"
                                className="ed-icon-btn ed-icon-btn-danger"
                                title="Remover prato deste dia"
                                aria-label="Remover prato deste dia"
                                onClick={() => removerItem(dia.idx, itemIdx)}
                              >
                                <Trash2 size={15} strokeWidth={1.8} />
                              </button>
                            </div>

                            <div className="row-actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                              <div className="row-actions" style={{ alignItems: 'center', gap: '0.5rem' }}>
                                <label className="ed-field-label" style={{ fontSize: '0.7rem' }}>
                                  Peso (kg):
                                </label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0.01"
                                  className="ed-field-input"
                                  style={{ width: '96px', height: '36px', padding: '0 0.65rem' }}
                                  value={item.pesoKg}
                                  onChange={e => atualizarItem(dia.idx, itemIdx, 'pesoKg', e.target.value)}
                                  required
                                />
                              </div>
                              {porcoesEstimadas != null && (
                                <span className="ed-chip">≈ {porcoesEstimadas} porções</span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {!bloqueado && (
                    <button
                      type="button"
                      className="ed-action-btn"
                      style={{ marginTop: 'auto', width: '100%' }}
                      onClick={() => adicionarPratoNoDia(dia.idx)}
                    >
                      <Plus size={15} /> Adicionar prato em {dia.weekday}
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        )}

        <section className="ed-panel-card">
          <div className="row-actions" style={{ justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
            <span className="text-sm" style={{ color: 'var(--ed-muted)' }}>
              O estoque atual será validado automaticamente para todos os pratos da semana ao salvar.
            </span>
            <div className="row-actions" style={{ gap: '0.6rem' }}>
              <Link to="/cardapios" className="ed-btn-ghost" style={{ textDecoration: 'none' }}>
                Cancelar
              </Link>
              <button type="submit" className="ed-btn-primary" disabled={salvando || totalPratos === 0}>
                {salvando ? (
                  <span className="spinner" />
                ) : (
                  <>
                    <Save size={16} />{' '}
                    {editarId != null ? 'Salvar Alterações' : 'Salvar Cardápio Semanal'}
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      </form>
    </AppLayout>
  )
}
