import { useEffect, useMemo, useState } from 'react'
import { ArrowUpDown, Award, BarChart3, Star, TrendingDown, TrendingUp, UtensilsCrossed } from 'lucide-react'
import { estatisticasAvaliacoesAdminApi } from '../services/api'
import type { EstatisticasAvaliacoesResponse } from '../types'

type SortField = 'media' | 'total' | 'ultimaAvaliacao'
type SortDir = 'asc' | 'desc'

const LINE_COLORS = [
  'var(--ed-ink)',
  '#C4B25E',
  '#581F0B',
  '#67a056',
]

function formatDateShort(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}`
}

function formatWeekdayShort(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return iso
  const dt = new Date(y, m - 1, d)
  const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
    .format(dt)
    .replace('.', '')
  return label.charAt(0).toUpperCase() + label.slice(1)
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
        if (active) setStats(data)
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

  // Gráfico de linhas por dia da semana e por refeição (média aritmética simples dos itens)
  const mealLineChart = useMemo(() => {
    if (!stats) return null
    const porRefeicao = stats.serieDiariaPorRefeicao ?? []
    const fallback = stats.serieDiaria ?? []

    const entries =
      porRefeicao.length > 0
        ? porRefeicao
        : fallback.map(d => ({
            data: d.data,
            tipoRefeicao: 'Refeição',
            media: d.media,
            total: d.total,
          }))

    if (entries.length === 0) return null

    const dias = Array.from(new Set(entries.map(e => e.data))).sort()
    const tipos = Array.from(new Set(entries.map(e => e.tipoRefeicao)))

    const width = 760
    const height = 230
    const padLeft = 40
    const padRight = 28
    const padTop = 22
    const padBottom = 42
    const usableW = width - padLeft - padRight
    const usableH = height - padTop - padBottom

    const xForIndex = (idx: number) =>
      dias.length === 1
        ? padLeft + usableW / 2
        : padLeft + (idx / (dias.length - 1)) * usableW

    const yForVal = (val: number) => {
      const ratio = (val - 1) / 4
      return padTop + usableH - Math.max(0, Math.min(1, ratio)) * usableH
    }

    const dayIndexMap = new Map(dias.map((d, i) => [d, i]))

    const series = tipos.map((tipo, sIdx) => {
      const pts = entries
        .filter(e => e.tipoRefeicao === tipo)
        .sort((a, b) => a.data.localeCompare(b.data))
        .map(e => ({
          data: e.data,
          media: e.media,
          total: e.total,
          x: xForIndex(dayIndexMap.get(e.data) ?? 0),
          y: yForVal(e.media),
        }))

      return {
        tipo,
        color: LINE_COLORS[sIdx % LINE_COLORS.length],
        points: pts,
        polyline: pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
      }
    })

    const diasResumo = dias.map((data, idx) => {
      const refeicoes = entries.filter(e => e.data === data)
      return {
        data,
        x: xForIndex(idx),
        weekday: formatWeekdayShort(data),
        shortDate: formatDateShort(data),
        refeicoes,
      }
    })

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      usableW,
      usableH,
      yForVal,
      series,
      diasResumo,
    }
  }, [stats])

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
              <div className="mt-2.5 text-base font-semibold truncate" style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }} title={stats.melhorPrato?.prato}>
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
              <div className="mt-2.5 text-base font-semibold truncate" style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }} title={stats.piorPrato?.prato}>
                {stats.piorPrato?.prato ?? '—'}
              </div>
              {stats.piorPrato && (
                <div className="mt-1 text-xs font-semibold" style={{ color: 'var(--ed-muted)' }}>
                  {stats.piorPrato.media.toFixed(2)} ({stats.piorPrato.total} aval.)
                </div>
              )}
            </div>
          </div>

          {/* 1º Gráfico (principal): Gráfico em Linhas — Dia da Semana × Média por Refeição */}
          <div className="p-6" style={cardStyle}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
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

              {mealLineChart && (
                <div className="flex flex-wrap items-center gap-3">
                  {mealLineChart.series.map(s => (
                    <span
                      key={s.tipo}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: 'var(--ed-ink)' }}
                    >
                      <span
                        className="inline-block w-3 h-1 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      {s.tipo}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {mealLineChart ? (
              <>
                <div className="ed-chart-canvas">
                  <svg
                    viewBox={`0 0 ${mealLineChart.width} ${mealLineChart.height}`}
                    className="w-full h-[230px] overflow-visible"
                    role="img"
                    aria-label="Gráfico de linhas da média diária de avaliações por refeição"
                  >
                    {/* Faixa vertical de destaque ao passar o mouse em um dia */}
                    {mealLineChart.diasResumo.map(d => {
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
                            height={mealLineChart.usableH + 16}
                            rx={10}
                            fill={isActive ? 'var(--ed-card-accent)' : 'transparent'}
                            style={{ transition: 'fill 180ms ease-out' }}
                          />
                        </g>
                      )
                    })}

                    {/* Linhas de referência do Eixo Y (1 a 5) */}
                    {[1, 2, 3, 4, 5].map(val => {
                      const y = mealLineChart.yForVal(val)
                      return (
                        <g key={val}>
                          <text
                            x={mealLineChart.padLeft - 12}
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

                    {/* Linhas de cada refeição */}
                    {mealLineChart.series.map(s => (
                      <g key={s.tipo}>
                        {s.points.length > 1 && (
                          <polyline
                            fill="none"
                            stroke={s.color}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={s.polyline}
                          />
                        )}
                        {s.points.map(p => {
                          const isActive = hoveredDay === p.data
                          return (
                            <circle
                              key={`${s.tipo}-${p.data}`}
                              cx={p.x}
                              cy={p.y}
                              r={isActive ? 6.5 : 4.5}
                              fill={isActive ? '#C1D032' : s.color}
                              stroke="var(--ed-bg)"
                              strokeWidth="2"
                              style={{ transition: 'r 160ms ease-out, fill 160ms ease-out' }}
                              onMouseEnter={() => setHoveredDay(p.data)}
                              onMouseLeave={() => setHoveredDay(prev => (prev === p.data ? null : prev))}
                            >
                              <title>{`${formatWeekdayShort(p.data)} (${formatDateShort(p.data)}) · ${s.tipo}: ${p.media.toFixed(2)} ★ (${p.total} aval.)`}</title>
                            </circle>
                          )
                        })}
                      </g>
                    ))}

                    {/* Rótulos do Eixo X (Dia da semana + data) */}
                    {mealLineChart.diasResumo.map(d => {
                      const isActive = hoveredDay === d.data
                      return (
                        <g
                          key={`xlabel-${d.data}`}
                          onMouseEnter={() => setHoveredDay(d.data)}
                          onMouseLeave={() => setHoveredDay(prev => (prev === d.data ? null : prev))}
                        >
                          <text
                            x={d.x}
                            y={mealLineChart.height - 20}
                            textAnchor="middle"
                            fontSize="11.5"
                            fontWeight={isActive ? '700' : '600'}
                            fill={isActive ? 'var(--ed-ink)' : 'var(--ed-muted)'}
                          >
                            {d.weekday}
                          </text>
                          <text
                            x={d.x}
                            y={mealLineChart.height - 6}
                            textAnchor="middle"
                            fontSize="10"
                            fill="var(--ed-muted)"
                            opacity="0.75"
                          >
                            {d.shortDate}
                          </text>
                        </g>
                      )
                    })}
                  </svg>
                </div>

                {/* Cards de cada dia com destaque estilo Fluxo da Cozinha + estrelas por refeição */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 mt-4">
                  {mealLineChart.diasResumo.map(d => {
                    const isActive = hoveredDay === d.data
                    return (
                      <div
                        key={d.data}
                        className={`ed-chart-day-card ${isActive ? 'is-active' : ''}`}
                        onMouseEnter={() => setHoveredDay(d.data)}
                        onMouseLeave={() => setHoveredDay(prev => (prev === d.data ? null : prev))}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <div>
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
                            <UtensilsCrossed size={15} strokeWidth={1.8} />
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {d.refeicoes.map(r => (
                            <div
                              key={`${d.data}-${r.tipoRefeicao}`}
                              className="flex flex-col gap-0.5 px-2.5 py-1.5 rounded-[10px]"
                              style={{ backgroundColor: 'var(--ed-chip-bg)' }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold truncate" style={{ color: 'var(--ed-ink)' }}>
                                  {r.tipoRefeicao}
                                </span>
                                <span className="text-xs font-bold shrink-0" style={{ color: 'var(--ed-ink)' }}>
                                  {r.media.toFixed(2)}
                                </span>
                              </div>
                              <StarStrip value={r.media} />
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            ) : (
              <p className="text-sm" style={{ color: 'var(--ed-muted)' }}>
                Sem série diária disponível.
              </p>
            )}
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
