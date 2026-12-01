import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import AppLayout from '../components/AppLayout'
import { criarCardapioApi, listarPratosApi } from '../services/api'
import type { PratoResponse } from '../types'

interface PratoDiaForm {
  pratoId: string
  pesoKg: string
}

function addDaysIso(baseIso: string, offset: number): string {
  const [y, m, d] = baseIso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + offset))
  return dt.toISOString().slice(0, 10)
}

function formatDayLabel(iso: string): { weekday: string; dateBr: string } {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0))
  const weekdayRaw = dt.toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' })
  const weekday = weekdayRaw.charAt(0).toUpperCase() + weekdayRaw.slice(1)
  const dateBr = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`
  return { weekday, dateBr }
}

export default function NovoCardapioPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()

  const initialStart = params.get('inicio') || new Date().toISOString().slice(0, 10)
  const [semanaInicio, setSemanaInicio] = useState(initialStart)
  const [pratos, setPratos] = useState<PratoResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  // 7 espaços (índices 0..6 correspondentes aos 7 dias a partir de semanaInicio)
  const [diasItens, setDiasItens] = useState<PratoDiaForm[][]>(() =>
    Array.from({ length: 7 }, () => [])
  )

  useEffect(() => {
    listarPratosApi()
      .then(setPratos)
      .catch(err => setErro(err instanceof Error ? err.message : 'Erro ao carregar pratos'))
      .finally(() => setLoading(false))
  }, [])

  const diasDaSemana = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(semanaInicio)) return []
    return Array.from({ length: 7 }, (_, idx) => {
      const iso = addDaysIso(semanaInicio, idx)
      const { weekday, dateBr } = formatDayLabel(iso)
      return { idx, iso, weekday, dateBr }
    })
  }, [semanaInicio])

  const pratosPorId = useMemo(() => {
    const map = new Map<number, PratoResponse>()
    pratos.forEach(p => map.set(p.id, p))
    return map
  }, [pratos])

  const totalPratos = diasItens.reduce((acc, list) => acc + list.length, 0)
  const totalKg = diasItens.reduce(
    (acc, list) => acc + list.reduce((s, it) => s + (Number(it.pesoKg) || 0), 0),
    0
  )

  function handleMudarSemana(novaData: string) {
    setSemanaInicio(novaData)
    if (novaData) {
      setParams({ inicio: novaData }, { replace: true })
    }
  }

  function adicionarPratoNoDia(diaIdx: number) {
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
      const diaIso = diasDaSemana[i].iso
      for (const item of diasItens[i]) {
        if (!item.pratoId) {
          setErro(`Selecione o prato em todos os espaços adicionados (${diasDaSemana[i].weekday}).`)
          window.scrollTo({ top: 0, behavior: 'smooth' })
          return
        }
        const peso = Number(item.pesoKg)
        if (!peso || peso <= 0) {
          setErro(`Informe um peso (kg) positivo em ${diasDaSemana[i].weekday}.`)
          window.scrollTo({ top: 0, behavior: 'smooth' })
          return
        }
        itensPayload.push({
          pratoId: Number(item.pratoId),
          dia: diaIso,
          pesoKg: peso,
        })
      }
    }

    if (itensPayload.length === 0) {
      setErro('Adicione pelo menos um prato em um dos 7 dias da semana antes de salvar.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setSalvando(true)
    try {
      await criarCardapioApi({
        semanaInicio,
        itens: itensPayload,
      })
      navigate('/cardapios', { state: { toast: 'Cardápio semanal criado com sucesso!' } })
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao criar cardápio')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Montar Cardápio Semanal (7 dias)</h1>
          <p className="page-subtitle">
            {diasDaSemana.length === 7
              ? `Semana de ${diasDaSemana[0].dateBr} a ${diasDaSemana[6].dateBr} — distribua os pratos nos 7 espaços abaixo`
              : 'Escolha o início da semana e distribua os pratos nos 7 dias'}
          </p>
        </div>
        <div className="row-actions">
          <Link to="/cardapios" className="btn btn-outline btn-sm">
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
        <div className="card">
          <div className="row-actions" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div className="field" style={{ maxWidth: '260px' }}>
              <label className="field-label" htmlFor="semana-inicio-input" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CalendarDays size={15} /> Início da semana (Dia 1)
              </label>
              <input
                id="semana-inicio-input"
                type="date"
                className="field-input"
                value={semanaInicio}
                onChange={e => handleMudarSemana(e.target.value)}
                required
              />
            </div>

            <div className="row-actions" style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
              <span className="badge">{totalPratos} prato(s) na semana</span>
              <span className="badge badge-muted">Total: {Number(totalKg.toFixed(2))} kg</span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="card empty-state">Carregando lista de pratos...</div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: '1rem',
            }}
          >
            {diasDaSemana.map(dia => {
              const lista = diasItens[dia.idx]
              return (
                <div
                  key={dia.idx}
                  className="card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.85rem',
                    borderTop: '3px solid var(--accent)',
                  }}
                >
                  <div className="row-actions" style={{ justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        Dia {dia.idx + 1} · {dia.dateBr}
                      </div>
                      <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>
                        {dia.weekday}
                      </h2>
                    </div>

                    <span className={`badge ${lista.length > 0 ? '' : 'badge-muted'}`}>
                      {lista.length} prato(s)
                    </span>
                  </div>

                  {lista.length === 0 ? (
                    <div
                      style={{
                        border: '1px dashed var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                        padding: '1.15rem 0.75rem',
                        textAlign: 'center',
                        color: 'var(--text-muted)',
                        fontSize: 'var(--font-size-sm)',
                      }}
                    >
                      Nenhum prato adicionado neste dia.
                    </div>
                  ) : (
                    <div className="form-stack" style={{ gap: '0.65rem' }}>
                      {lista.map((item, itemIdx) => {
                        const pratoObj = item.pratoId ? pratosPorId.get(Number(item.pratoId)) : undefined
                        const rend = pratoObj?.receita?.rendimentoPorcoes
                        const porcoesEstimadas =
                          rend && Number(item.pesoKg) > 0 ? Math.round(rend * Number(item.pesoKg)) : null
                        return (
                          <div
                            key={itemIdx}
                            style={{
                              padding: '0.75rem',
                              borderRadius: 'var(--radius-md)',
                              border: '1px solid var(--border-default)',
                              background: 'var(--bg-surface-alt)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.5rem',
                            }}
                          >
                            <div className="row-actions" style={{ alignItems: 'center' }}>
                              <select
                                className="field-input"
                                style={{ flex: 2, minWidth: '150px' }}
                                value={item.pratoId}
                                onChange={e => atualizarItem(dia.idx, itemIdx, 'pratoId', e.target.value)}
                                required
                              >
                                <option value="">Selecione o prato...</option>
                                {pratos.map(pr => (
                                  <option key={pr.id} value={pr.id}>
                                    {pr.nome}{pr.categoria ? ` [${pr.categoria}]` : ''}
                                  </option>
                                ))}
                              </select>

                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                title="Remover prato deste dia"
                                onClick={() => removerItem(dia.idx, itemIdx)}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>

                            <div className="row-actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                              <div className="row-actions" style={{ alignItems: 'center' }}>
                                <label className="field-label" style={{ fontSize: '0.78rem' }}>
                                  Peso (kg):
                                </label>
                                <input
                                  type="number"
                                  step="0.5"
                                  min="0.1"
                                  className="field-input"
                                  style={{ width: '95px', padding: '0.45rem 0.6rem' }}
                                  value={item.pesoKg}
                                  onChange={e => atualizarItem(dia.idx, itemIdx, 'pesoKg', e.target.value)}
                                  required
                                />
                              </div>
                              {porcoesEstimadas != null && (
                                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                  ≈ {porcoesEstimadas} porções
                                </span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn-outline btn-sm btn-full"
                    style={{ marginTop: 'auto' }}
                    onClick={() => adicionarPratoNoDia(dia.idx)}
                  >
                    <Plus size={15} /> Adicionar prato em {dia.weekday}
                  </button>
                </div>
              )
            })}
          </div>
        )}

        <div className="card">
          <div className="row-actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
              O estoque atual será validado automaticamente para todos os pratos da semana ao salvar.
            </span>
            <div className="row-actions">
              <Link to="/cardapios" className="btn btn-ghost">
                Cancelar
              </Link>
              <button type="submit" className="btn btn-primary" disabled={salvando || totalPratos === 0}>
                {salvando ? <span className="spinner" /> : <><Save size={16} /> Salvar Cardápio Semanal</>}
              </button>
            </div>
          </div>
        </div>
      </form>
    </AppLayout>
  )
}

