import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpDown,
  Award,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Star,
  TrendingDown,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-react'
import { estatisticasAvaliacoesAdminApi } from '../services/api'
import type { EstatisticasAvaliacoesResponse } from '../types'

type SortField = 'media' | 'total' | 'ultimaAvaliacao'
type SortDir = 'asc' | 'desc'

const WEEKDAYS_PT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const

function toIsoLocal(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getMondayOfDate(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  return d
}

function parseIsoLocal(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

function formatWeekRangeShort(monday: Date): string {
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
  const monthFmt = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
  const mStart = monthFmt.format(monday).replace('.', '')
  const mEnd = monthFmt.format(sunday).replace('.', '')
  const dStart = String(monday.getDate()).padStart(2, '0')
  const dEnd = String(sunday.getDate()).padStart(2, '0')
  if (monday.getMonth() === sunday.getMonth()) {
    return `${dStart} – ${dEnd} ${mEnd} ${sunday.getFullYear()}`
  }
  return `${dStart} ${mStart} – ${dEnd} ${mEnd} ${sunday.getFullYear()}`
}

function formatDateShort(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}`
}

function formatDateTimePtBr(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10)
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function StarStrip({ value }: { value: number }) {
  const rounded = Math.round(value)
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(2)} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map(n => (
        <Star
          key={n}
          size={12}
          strokeWidth={1.8}
          style={{
            color: n <= rounded ? '#C4B25E' : 'var(--ed-faint)',
            fill: n <= rounded ? '#C4B25E' : 'transparent',
          }}
          aria-hidden="true"
        />
      ))}
    </span>
  )
}

export default function AdminAvaliacoesStats() {
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')
  const [tipoRefeicao, setTipoRefeicao] = useState('')

  const [stats, setStats] = useState<EstatisticasAvaliacoesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')

  const [sortField, setSortField] = useState<SortField>('media')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [hoveredDay, setHoveredDay] = useState<string | null>(null)
  const [weekMonday, setWeekMonday] = useState<Date>(() => getMondayOfDate(new Date()))
  const [weekInitialized, setWeekInitialized] = useState(false)
  const chartContainerRef = useRef<HTMLDivElement | null>(null)
  const [chartWidth, setChartWidth] = useState(760)

  useEffect(() => {
    const el = chartContainerRef.current
    if (!el) return
    const updateWidth = () => {
      const w = el.clientWidth
      if (w > 120) setChartWidth(Math.round(w))
    }
    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(el)
    return () => observer.disconnect()
  }, [loading, stats])

  useEffect(() => {
    let active = true
    setLoading(true)
    setErro('')
    estatisticasAvaliacoesAdminApi({
      de: de || undefined,
      ate: ate || undefined,
      tipoRefeicao: tipoRefeicao || undefined,
    })
      .then(data => {
        if (!active) return
        setStats(data)
        if (!weekInitialized) {
          const allDates = [
            ...(data.serieDiariaPorRefeicao ?? []).map(i => i.data),
            ...(data.serieDiaria ?? []).map(i => i.data),
          ].sort()
          if (allDates.length > 0) {
            const latest = parseIsoLocal(allDates[allDates.length - 1])
            setWeekMonday(getMondayOfDate(latest))
          }
          setWeekInitialized(true)
        }
      })
      .catch(err => {
        if (active) {
          setErro(err instanceof Error ? err.message : 'Erro ao carregar estatísticas de avaliações.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [de, ate, tipoRefeicao])

  function shiftWeek(deltaWeeks: number) {
    setWeekMonday(prev => {
      const next = new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + deltaWeeks * 7)
      return next
    })
    setHoveredDay(null)
  }

  function goToCurrentWeek() {
    setWeekMonday(getMondayOfDate(new Date()))
    setHoveredDay(null)
  }

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir(d => (d === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const pratosOrdenados = useMemo(() => {
    if (!stats) return []
    const copy = [...stats.pratos]
    copy.sort((a, b) => {
      let diff = 0
      if (sortField === 'media') diff = a.media - b.media
      else if (sortField === 'total') diff = a.total - b.total
      else diff = (a.ultimaAvaliacao || '').localeCompare(b.ultimaAvaliacao || '')
      return sortDir === 'asc' ? diff : -diff
    })
    return copy
  }, [stats, sortField, sortDir])

  const maxDistCount = useMemo(() => {
    if (!stats) return 1
    return Math.max(1, ...[1, 2, 3, 4, 5].map(n => stats.distribuicaoGeral[String(n)] ?? 0))
  }, [stats])

  // Dados da semana selecionada (Seg..Dom) com média única por dia ocupando toda a extensão do grid
  const mealLineChart = useMemo(() => {
    const serieDiaria = stats?.serieDiaria ?? []
    const porRefeicao = stats?.serieDiariaPorRefeicao ?? []

    const mediaPorDiaMap = new Map<string, { media: number; total: number }>()
    for (const d of serieDiaria) {
      mediaPorDiaMap.set(d.data, { media: d.media, total: d.total })
    }

    const allWeekDays = Array.from({ length: 7 }, (_, idx) => {
      const dt = new Date(
        weekMonday.getFullYear(),
        weekMonday.getMonth(),
        weekMonday.getDate() + idx
      )
      const iso = toIsoLocal(dt)
      const refeicoesDia = porRefeicao.filter(e => e.data === iso)
      const diaGeral = mediaPorDiaMap.get(iso)

      // Média aritmética simples do dia (se houver pratos/refeições no dia, calcula a média consolidada única)
      let mediaDia: number | null = null
      let totalDia = 0
      if (refeicoesDia.length > 0) {
        const somaMedias = refeicoesDia.reduce((acc, r) => acc + r.media, 0)
        mediaDia = Number((somaMedias / refeicoesDia.length).toFixed(2))
        totalDia = refeicoesDia.reduce((acc, r) => acc + r.total, 0)
      } else if (diaGeral) {
        mediaDia = diaGeral.media
        totalDia = diaGeral.total
      }

      return {
        data: iso,
        weekday: WEEKDAYS_PT[idx],
        shortDate: formatDateShort(iso),
        isWeekend: idx >= 5,
        mediaDia,
        totalDia,
        refeicoes: refeicoesDia,
      }
    })

    // Oculta sábado e domingo quando não houver funcionamento/avaliações liberadas nesses dias
    const weekDays = allWeekDays.filter(d => !d.isWeekend || d.mediaDia != null)

    const width = Math.max(360, chartWidth - 28)
    const height = 272
    const padLeft = 38
    const padRight = 24
    const padTop = 20
    const axisBottomGap = 46
    const usableW = Math.max(200, width - padLeft - padRight)
    const axisY = height - axisBottomGap
    const usableH = axisY - padTop - 12

    // Distribui os dias visíveis (Seg..Sex, ou incluindo Sáb/Dom se liberados) por toda a extensão do grid
    const divisor = Math.max(1, weekDays.length - 1)
    const xForIndex = (idx: number) => padLeft + 26 + (idx / divisor) * Math.max(100, usableW - 52)
    const yForVal = (val: number) => {
      const ratio = (val - 1) / 4
      return padTop + usableH - Math.max(0, Math.min(1, ratio)) * usableH
    }

    const diasComCoords = weekDays.map((d, idx) => ({
      ...d,
      x: xForIndex(idx),
      y: d.mediaDia != null ? yForVal(d.mediaDia) : null,
    }))

    const points = diasComCoords
      .filter((d): d is typeof d & { mediaDia: number; y: number } => d.mediaDia != null && d.y != null)
      .map(d => ({
        data: d.data,
        weekday: d.weekday,
        shortDate: d.shortDate,
        media: d.mediaDia,
        total: d.totalDia,
        x: d.x,
        y: d.y,
      }))

    const polyline = points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
    const diasComAvaliacao = diasComCoords.filter(d => d.mediaDia != null)

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      axisY,
      usableW,
      usableH,
      yForVal,
      points,
      polyline,
      diasSemana: diasComCoords,
      diasComAvaliacao,
    }
  }, [stats, weekMonday, chartWidth])

  const cardStyle: React.CSSProperties = {
    backgroundColor: 'var(--ed-card)',
    border: 'none',
    borderRadius: '14px',
    boxShadow: 'none',
  }

  return (
    <section aria-labelledby="admin-avaliacoes-titulo" className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <p className="ed-panel-kicker">
            <span aria-hidden="true" className="ed-panel-kicker-line" />
            Avaliação do público
          </p>
          <h2
            id="admin-avaliacoes-titulo"
            className="text-xl sm:text-2xl font-semibold tracking-[-0.02em]"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}
          >
            Estatísticas de Avaliações
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--ed-muted)' }}>
            Média aritmética simples por refeição e desempenho dos pratos no cardápio semanal
          </p>
        </div>

        {/* Filtros de período e tipo de refeição */}
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--ed-muted)' }}>
            <span>De</span>
            <input
              type="date"
              value={de}
              onChange={e => setDe(e.target.value)}
              className="h-9 px-2.5 rounded-[10px] border-0 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032]"
              style={{
                backgroundColor: 'var(--ed-card)',
                color: 'var(--ed-ink)',
              }}
            />
          </label>

          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--ed-muted)' }}>
            <span>Até</span>
            <input
              type="date"
              value={ate}
              onChange={e => setAte(e.target.value)}
              className="h-9 px-2.5 rounded-[10px] border-0 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032]"
              style={{
                backgroundColor: 'var(--ed-card)',
                color: 'var(--ed-ink)',
              }}
            />
          </label>

          <select
            aria-label="Filtrar por tipo de refeição"
            value={tipoRefeicao}
            onChange={e => setTipoRefeicao(e.target.value)}
            className="h-9 px-3 rounded-[10px] border-0 text-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032]"
            style={{
              backgroundColor: 'var(--ed-card)',
              color: 'var(--ed-ink)',
            }}
          >
            <option value="">Todos os tipos</option>
            {(stats?.tiposDisponiveis ?? []).map(t => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {(de || ate || tipoRefeicao) && (
            <button
              type="button"
              onClick={() => {
                setDe('')
                setAte('')
                setTipoRefeicao('')
              }}
              className="h-9 px-3 rounded-[10px] border-0 text-xs font-bold cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032]"
              style={{ backgroundColor: 'var(--ed-card-hover)', color: 'var(--ed-ink)' }}
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {erro && (
        <div className="p-4 rounded-[14px] mb-4 text-sm text-[#b83227]" style={cardStyle}>
          {erro}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-sm" style={{ ...cardStyle, color: 'var(--ed-muted)' }}>
          Carregando estatísticas de avaliações...
        </div>
      ) : !stats || stats.totalAvaliacoes === 0 ? (
        <div className="p-10 text-center flex flex-col items-center gap-3" style={cardStyle}>
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'rgba(196, 178, 94, 0.16)' }}
          >
            <Star size={24} style={{ color: '#C4B25E' }} aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold" style={{ color: 'var(--ed-ink)' }}>
            Nenhuma avaliação registrada neste período
          </h3>
          <p className="text-sm max-w-[420px]" style={{ color: 'var(--ed-muted)' }}>
            Assim que os visitantes avaliarem os pratos no calendário público da semana, os indicadores, gráficos e rankings aparecerão aqui.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 4 Cards de resumo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="stat-card">
              <div className="flex items-center justify-between text-[0.72rem] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--ed-muted)' }}>
                <span>Média Geral</span>
                <Star size={16} style={{ color: '#C4B25E', fill: '#C4B25E' }} aria-hidden="true" />
              </div>
              <div className="mt-3 text-3xl font-semibold tracking-[-0.02em]" style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}>
                {stats.mediaGeral.toFixed(2)}
                <span className="text-sm font-normal ml-1" style={{ color: 'var(--ed-muted)' }}>/ 5</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="flex items-center justify-between text-[0.72rem] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--ed-muted)' }}>
                <span>Total de Avaliações</span>
                <BarChart3 size={16} style={{ color: 'var(--ed-ink)' }} aria-hidden="true" />
              </div>
              <div className="mt-3 text-3xl font-semibold tracking-[-0.02em]" style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}>
                {stats.totalAvaliacoes}
              </div>
            </div>

            <div className="stat-card">
              <div className="flex items-center justify-between text-[0.72rem] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--ed-muted)' }}>
                <span>Melhor Prato</span>
                <Award size={16} style={{ color: '#C4B25E' }} aria-hidden="true" />
              </div>
              <div
                className={`mt-2.5 text-base font-semibold truncate ${stats.melhorPrato?.prato ? 'has-semi-tooltip has-semi-tooltip-left' : ''}`}
                style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}
                data-tooltip={stats.melhorPrato?.prato || undefined}
              >
                {stats.melhorPrato?.prato ?? '—'}
              </div>
              {stats.melhorPrato && (
                <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold" style={{ color: '#C4B25E' }}>
                  <TrendingUp size={13} aria-hidden="true" />
                  {stats.melhorPrato.media.toFixed(2)} ({stats.melhorPrato.total} aval.)
                </div>
              )}
            </div>

            <div className="stat-card">
              <div className="flex items-center justify-between text-[0.72rem] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--ed-muted)' }}>
                <span>Menor Nota</span>
                <TrendingDown size={16} style={{ color: 'var(--ed-muted)' }} aria-hidden="true" />
              </div>
              <div
                className={`mt-2.5 text-base font-semibold truncate ${stats.piorPrato?.prato ? 'has-semi-tooltip has-semi-tooltip-left' : ''}`}
                style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}
                data-tooltip={stats.piorPrato?.prato || undefined}
              >
                {stats.piorPrato?.prato ?? '—'}
              </div>
              {stats.piorPrato && (
                <div className="mt-1 text-xs font-semibold" style={{ color: 'var(--ed-muted)' }}>
                  {stats.piorPrato.media.toFixed(2)} ({stats.piorPrato.total} aval.)
                </div>
              )}
            </div>
          </div>

          {/* 1º Gráfico (principal): Esquerda = Gráfico + Legenda | Direita = Navegação de Semana + Cards */}
          <div className="p-6" style={cardStyle}>
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-6 items-start">
              {/* Seção Esquerda (Azul): Cabeçalho, Gráfico alinhado à esquerda e Legenda */}
              <div className="min-w-0">
                <div className="mb-3">
                  <h3
                    className="text-xs font-semibold uppercase tracking-[0.14em]"
                    style={{ color: 'var(--ed-muted)' }}
                  >
                    Média das Notas por Dia e Refeição
                  </h3>
                  <p className="text-xs mt-1" style={{ color: 'var(--ed-muted)' }}>
                    Eixo X: dia da semana · Eixo Y: média aritmética simples dos pratos de cada refeição (1 a 5)
                  </p>
                </div>

                <div ref={chartContainerRef} className="ed-chart-canvas">
                  <svg
                    viewBox={`0 0 ${mealLineChart.width} ${mealLineChart.height}`}
                    width="100%"
                    height={mealLineChart.height}
                    className="w-full block overflow-visible"
                    role="img"
                    aria-label="Gráfico de linhas da média diária das avaliações"
                  >
                    {/* Faixa vertical de destaque ao passar o mouse em um dia */}
                    {mealLineChart.diasSemana.map(d => {
                      const isActive = hoveredDay === d.data
                      return (
                        <g
                          key={`band-${d.data}`}
                          onMouseEnter={() => setHoveredDay(d.data)}
                          onMouseLeave={() => setHoveredDay(prev => (prev === d.data ? null : prev))}
                        >
                          <rect
                            x={d.x - 24}
                            y={mealLineChart.padTop - 8}
                            width={48}
                            height={mealLineChart.axisY - mealLineChart.padTop + 8}
                            rx={10}
                            fill={isActive ? 'var(--ed-card-accent)' : 'transparent'}
                            style={{ transition: 'fill 180ms ease-out' }}
                          />
                        </g>
                      )
                    })}

                    {/* Eixo Y (linha vertical) e Eixo X (linha horizontal de referência) */}
                    <line
                      x1={mealLineChart.padLeft}
                      y1={mealLineChart.padTop - 6}
                      x2={mealLineChart.padLeft}
                      y2={mealLineChart.axisY}
                      stroke="var(--ed-ink)"
                      strokeOpacity="0.45"
                      strokeWidth="1.5"
                    />
                    <line
                      x1={mealLineChart.padLeft}
                      y1={mealLineChart.axisY}
                      x2={mealLineChart.width - mealLineChart.padRight}
                      y2={mealLineChart.axisY}
                      stroke="var(--ed-ink)"
                      strokeOpacity="0.45"
                      strokeWidth="1.5"
                    />

                    {/* Rótulos e marcações do Eixo Y (1 a 5) */}
                    {[1, 2, 3, 4, 5].map(val => {
                      const y = mealLineChart.yForVal(val)
                      return (
                        <g key={val}>
                          <line
                            x1={mealLineChart.padLeft - 4}
                            y1={y}
                            x2={mealLineChart.padLeft}
                            y2={y}
                            stroke="var(--ed-ink)"
                            strokeOpacity="0.4"
                            strokeWidth="1.2"
                          />
                          <text
                            x={mealLineChart.padLeft - 10}
                            y={y + 4}
                            textAnchor="end"
                            fontSize="11"
                            fontWeight="600"
                            fill="var(--ed-muted)"
                          >
                            {val}
                          </text>
                        </g>
                      )
                    })}

                    {/* Linha única consolidada com a média diária */}
                    {mealLineChart.points.length > 1 && (
                      <polyline
                        fill="none"
                        stroke="var(--ed-ink)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={mealLineChart.polyline}
                      />
                    )}

                    {mealLineChart.points.map(p => {
                      const isActive = hoveredDay === p.data
                      return (
                        <g
                          key={`pt-${p.data}`}
                          onMouseEnter={() => setHoveredDay(p.data)}
                          onMouseLeave={() => setHoveredDay(prev => (prev === p.data ? null : prev))}
                        >
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={isActive ? 6.5 : 4.8}
                            fill={isActive ? '#C1D032' : 'var(--ed-ink)'}
                            stroke="var(--ed-bg)"
                            strokeWidth="2"
                            style={{ transition: 'r 160ms ease-out, fill 160ms ease-out' }}
                          >
                            <title>{`${p.weekday} (${p.shortDate}) · Média do dia: ${p.media.toFixed(2)} ★ (${p.total} aval.)`}</title>
                          </circle>
                          {isActive && (
                            <text
                              x={p.x}
                              y={p.y - 12}
                              textAnchor="middle"
                              fontSize="11"
                              fontWeight="700"
                              fill="var(--ed-ink)"
                            >
                              {p.media.toFixed(2)} ★
                            </text>
                          )}
                        </g>
                      )
                    })}

                    {/* Rótulos do Eixo X abaixo da linha de referência (Seg..Dom + data) */}
                    {mealLineChart.diasSemana.map(d => {
                      const isActive = hoveredDay === d.data
                      const hasData = d.mediaDia != null
                      return (
                        <g
                          key={`xlabel-${d.data}`}
                          onMouseEnter={() => setHoveredDay(d.data)}
                          onMouseLeave={() => setHoveredDay(prev => (prev === d.data ? null : prev))}
                        >
                          <line
                            x1={d.x}
                            y1={mealLineChart.axisY}
                            x2={d.x}
                            y2={mealLineChart.axisY + 4}
                            stroke="var(--ed-ink)"
                            strokeOpacity="0.4"
                            strokeWidth="1.2"
                          />
                          <text
                            x={d.x}
                            y={mealLineChart.axisY + 19}
                            textAnchor="middle"
                            fontSize="11.5"
                            fontWeight={isActive || hasData ? '700' : '600'}
                            fill={isActive ? 'var(--ed-ink)' : 'var(--ed-muted)'}
                            opacity={hasData || isActive ? 1 : 0.6}
                          >
                            {d.weekday}
                          </text>
                          <text
                            x={d.x}
                            y={mealLineChart.axisY + 33}
                            textAnchor="middle"
                            fontSize="10"
                            fill="var(--ed-muted)"
                            opacity={hasData || isActive ? 0.85 : 0.45}
                          >
                            {d.shortDate}
                          </text>
                        </g>
                      )
                    })}
                  </svg>
                </div>

                {/* Legenda dentro da seção esquerda */}
                <div className="flex flex-wrap items-center gap-4 mt-3 px-1">
                  <span
                    className="inline-flex items-center gap-2 text-xs font-semibold"
                    style={{ color: 'var(--ed-ink)' }}
                  >
                    <span
                      className="inline-block w-3.5 h-1 rounded-full"
                      style={{ backgroundColor: 'var(--ed-ink)' }}
                    />
                    Média consolidada do dia (refeição)
                  </span>
                </div>
              </div>

              {/* Seção Direita (Laranja): Navegação da semana + Cards verticais dos dias */}
              <aside className="flex flex-col gap-3 min-w-0">
                <div
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-[12px]"
                  style={{ backgroundColor: 'var(--ed-chip-bg)' }}
                >
                  <button
                    type="button"
                    className="ed-chart-nav-btn has-semi-tooltip has-semi-tooltip-left"
                    onClick={() => shiftWeek(-1)}
                    aria-label="Semana anterior"
                    data-tooltip="Semana anterior"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <div className="text-center min-w-0">
                    <p
                      className="text-xs font-bold truncate"
                      style={{ color: 'var(--ed-ink)' }}
                    >
                      {formatWeekRangeShort(weekMonday)}
                    </p>
                    <button
                      type="button"
                      onClick={goToCurrentWeek}
                      className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] bg-transparent border-0 cursor-pointer hover:underline"
                      style={{ color: 'var(--ed-muted)' }}
                    >
                      Semana atual
                    </button>
                  </div>

                  <button
                    type="button"
                    className="ed-chart-nav-btn has-semi-tooltip"
                    onClick={() => shiftWeek(1)}
                    aria-label="Próxima semana"
                    data-tooltip="Próxima semana"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                {mealLineChart.diasComAvaliacao.length === 0 ? (
                  <div
                    className="rounded-[14px] p-5 text-center text-xs leading-relaxed"
                    style={{ backgroundColor: 'var(--ed-chip-bg)', color: 'var(--ed-muted)' }}
                  >
                    Nenhuma avaliação registrada nesta semana. Use as setas acima para navegar entre as semanas.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5 max-h-[290px] overflow-y-auto pr-0.5">
                    {mealLineChart.diasComAvaliacao.map(d => {
                      const isActive = hoveredDay === d.data
                      return (
                        <div
                          key={d.data}
                          className={`ed-chart-day-card ${isActive ? 'is-active' : ''}`}
                          onMouseEnter={() => setHoveredDay(d.data)}
                          onMouseLeave={() => setHoveredDay(prev => (prev === d.data ? null : prev))}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-baseline gap-2">
                              <p
                                className="text-sm font-semibold leading-tight"
                                style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}
                              >
                                {d.weekday}
                              </p>
                              <span className="text-[0.72rem] font-semibold" style={{ color: 'var(--ed-muted)' }}>
                                {d.shortDate}
                              </span>
                            </div>
                            <span className="ed-chart-day-icon" aria-hidden="true">
                              <UtensilsCrossed size={14} strokeWidth={1.8} />
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            {d.mediaDia != null && (
                              <div
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[10px]"
                                style={{ backgroundColor: 'var(--ed-chip-bg)' }}
                              >
                                <div className="min-w-0">
                                  <span className="text-xs font-semibold block truncate" style={{ color: 'var(--ed-ink)' }}>
                                    Média do dia ({d.totalDia} aval.)
                                  </span>
                                  <StarStrip value={d.mediaDia} />
                                </div>
                                <span className="text-xs font-bold shrink-0" style={{ color: 'var(--ed-ink)' }}>
                                  {d.mediaDia.toFixed(2)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </aside>
            </div>
          </div>

          {/* 2º bloco: Distribuição de Notas (1 a 5) + Avaliações por Prato */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="p-6" style={cardStyle}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] mb-4" style={{ color: 'var(--ed-muted)' }}>
                Distribuição de Notas (1 a 5)
              </h3>
              <div className="space-y-3">
                {[5, 4, 3, 2, 1].map(n => {
                  const count = stats.distribuicaoGeral[String(n)] ?? 0
                  const pct = stats.totalAvaliacoes > 0 ? Math.round((count / stats.totalAvaliacoes) * 100) : 0
                  const barWidth = Math.round((count / maxDistCount) * 100)
                  return (
                    <div key={n} className="flex items-center gap-3 text-sm">
                      <span className="w-12 inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--ed-ink)' }}>
                        {n}
                        <Star size={13} style={{ color: '#C4B25E', fill: '#C4B25E' }} aria-hidden="true" />
                      </span>
                      <div className="flex-1 h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--ed-chip-bg)' }}>
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: n >= 4 ? '#C4B25E' : 'var(--ed-ink)',
                          }}
                        />
                      </div>
                      <span className="w-16 text-right text-xs font-medium" style={{ color: 'var(--ed-muted)' }}>
                        {count} ({pct}%)
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Tabela ordenável de pratos */}
            <div className="p-6 lg:col-span-2 overflow-x-auto" style={cardStyle}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] mb-4" style={{ color: 'var(--ed-muted)' }}>
                Avaliações por Prato
              </h3>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr style={{ color: 'var(--ed-muted)' }}>
                    <th className="py-2.5 pr-4 font-semibold">Prato</th>
                    <th className="py-2.5 px-4 font-semibold">Tipo</th>
                    <th className="py-2.5 px-4 font-semibold">
                      <button
                        type="button"
                        onClick={() => toggleSort('media')}
                        className="inline-flex items-center gap-1 bg-transparent border-0 font-semibold cursor-pointer"
                        style={{ color: 'inherit' }}
                      >
                        Média <ArrowUpDown size={13} aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-2.5 px-4 font-semibold">
                      <button
                        type="button"
                        onClick={() => toggleSort('total')}
                        className="inline-flex items-center gap-1 bg-transparent border-0 font-semibold cursor-pointer"
                        style={{ color: 'inherit' }}
                      >
                        Total <ArrowUpDown size={13} aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-2.5 pl-4 font-semibold">
                      <button
                        type="button"
                        onClick={() => toggleSort('ultimaAvaliacao')}
                        className="inline-flex items-center gap-1 bg-transparent border-0 font-semibold cursor-pointer"
                        style={{ color: 'inherit' }}
                      >
                        Última Avaliação <ArrowUpDown size={13} aria-hidden="true" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pratosOrdenados.map(p => (
                    <tr
                      key={p.pratoId}
                      className="transition-colors duration-150 hover:bg-black/[0.025]"
                    >
                      <td className="py-3 pr-4 font-semibold" style={{ color: 'var(--ed-ink)' }}>
                        {p.prato}
                      </td>
                      <td className="py-3 px-4" style={{ color: 'var(--ed-muted)' }}>
                        {p.tipoRefeicao || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--ed-ink)' }}>
                          <Star size={14} style={{ color: '#C4B25E', fill: '#C4B25E' }} aria-hidden="true" />
                          {p.media.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-3 px-4" style={{ color: 'var(--ed-ink)' }}>
                        {p.total}
                      </td>
                      <td className="py-3 pl-4 text-xs" style={{ color: 'var(--ed-muted)' }}>
                        {formatDateTimePtBr(p.ultimaAvaliacao)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
