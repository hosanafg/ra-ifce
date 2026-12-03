import { useEffect, useMemo, useState } from 'react'
import { ArrowUpDown, Award, BarChart3, Star, TrendingDown, TrendingUp } from 'lucide-react'
import { estatisticasAvaliacoesAdminApi } from '../services/api'
import type { EstatisticasAvaliacoesResponse } from '../types'

type SortField = 'media' | 'total' | 'ultimaAvaliacao'
type SortDir = 'asc' | 'desc'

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

export default function AdminAvaliacoesStats() {
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')
  const [tipoRefeicao, setTipoRefeicao] = useState('')

  const [stats, setStats] = useState<EstatisticasAvaliacoesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')

  const [sortField, setSortField] = useState<SortField>('media')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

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

  // Pontos do gráfico de linha (SVG 480x180)
  const lineChart = useMemo(() => {
    const serie = stats?.serieDiaria ?? []
    if (serie.length === 0) return null
    const width = 480
    const height = 180
    const padX = 34
    const padY = 20
    const usableW = width - padX * 2
    const usableH = height - padY * 2

    const points = serie.map((item, idx) => {
      const x =
        serie.length === 1
          ? padX + usableW / 2
          : padX + (idx / (serie.length - 1)) * usableW
      const ratio = (item.media - 1) / 4 // escala 1..5
      const y = padY + usableH - Math.max(0, Math.min(1, ratio)) * usableH
      return { x, y, ...item }
    })

    const polyline = points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
    const areaPath =
      `M ${points[0].x.toFixed(1)},${(padY + usableH).toFixed(1)} ` +
      points.map(p => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') +
      ` L ${points[points.length - 1].x.toFixed(1)},${(padY + usableH).toFixed(1)} Z`

    return { width, height, padX, padY, usableH, points, polyline, areaPath }
  }, [stats])

  const cardStyle: React.CSSProperties = {
    backgroundColor: 'var(--bg-surface)',
    border: 'none',
    borderRadius: '16px',
    boxShadow: '0 1px 2px rgba(26, 48, 30, 0.06), 0 8px 24px rgba(26, 48, 30, 0.06)',
  }

  return (
    <section aria-labelledby="admin-avaliacoes-titulo" className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <h2
            id="admin-avaliacoes-titulo"
            className="text-xl font-semibold tracking-[-0.02em]"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
          >
            Estatísticas de Avaliações
          </h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Desempenho dos pratos avaliados pelo público no cardápio semanal
          </p>
        </div>

        {/* Filtros de período e tipo de refeição */}
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>De</span>
            <input
              type="date"
              value={de}
              onChange={e => setDe(e.target.value)}
              className="h-9 px-2.5 rounded-[10px] border-0 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                boxShadow: '0 1px 2px rgba(26, 48, 30, 0.08)',
              }}
            />
          </label>

          <label className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>Até</span>
            <input
              type="date"
              value={ate}
              onChange={e => setAte(e.target.value)}
              className="h-9 px-2.5 rounded-[10px] border-0 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                boxShadow: '0 1px 2px rgba(26, 48, 30, 0.08)',
              }}
            />
          </label>

          <select
            aria-label="Filtrar por tipo de refeição"
            value={tipoRefeicao}
            onChange={e => setTipoRefeicao(e.target.value)}
            className="h-9 px-3 rounded-[10px] border-0 text-sm cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              boxShadow: '0 1px 2px rgba(26, 48, 30, 0.08)',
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
              className="h-9 px-3 rounded-[10px] border-0 text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'rgba(255,255,255,0.15)', color: '#ffffff' }}
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {erro && (
        <div className="p-4 rounded-[14px] mb-4 text-sm text-[#fecaca]" style={cardStyle}>
          {erro}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-sm" style={{ ...cardStyle, color: 'var(--text-muted)' }}>
          Carregando estatísticas de avaliações...
        </div>
      ) : !stats || stats.totalAvaliacoes === 0 ? (
        <div className="p-10 text-center flex flex-col items-center gap-3" style={cardStyle}>
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'rgba(196, 178, 94, 0.16)' }}
          >
            <Star size={24} style={{ color: '#fde68a' }} aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Nenhuma avaliação registrada neste período
          </h3>
          <p className="text-sm max-w-[420px]" style={{ color: 'var(--text-muted)' }}>
            Assim que os visitantes avaliarem os pratos no calendário público da semana, os indicadores, gráficos e rankings aparecerão aqui.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 4 Cards de resumo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5" style={cardStyle}>
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: 'var(--text-muted)' }}>
                <span>Média Geral</span>
                <Star size={16} style={{ color: '#fde68a', fill: '#fde68a' }} aria-hidden="true" />
              </div>
              <div className="mt-2.5 text-3xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                {stats.mediaGeral.toFixed(2)}
                <span className="text-sm font-normal ml-1" style={{ color: 'var(--text-muted)' }}>/ 5</span>
              </div>
            </div>

            <div className="p-5" style={cardStyle}>
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: 'var(--text-muted)' }}>
                <span>Total de Avaliações</span>
                <BarChart3 size={16} style={{ color: '#ffffff' }} aria-hidden="true" />
              </div>
              <div className="mt-2.5 text-3xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                {stats.totalAvaliacoes}
              </div>
            </div>

            <div className="p-5" style={cardStyle}>
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: 'var(--text-muted)' }}>
                <span>Melhor Prato</span>
                <Award size={16} style={{ color: '#fde68a' }} aria-hidden="true" />
              </div>
              <div className="mt-2 text-base font-semibold truncate" style={{ color: 'var(--text-primary)' }} title={stats.melhorPrato?.prato}>
                {stats.melhorPrato?.prato ?? '—'}
              </div>
              {stats.melhorPrato && (
                <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold" style={{ color: '#fde68a' }}>
                  <TrendingUp size={13} aria-hidden="true" />
                  {stats.melhorPrato.media.toFixed(2)} ({stats.melhorPrato.total} aval.)
                </div>
              )}
            </div>

            <div className="p-5" style={cardStyle}>
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: 'var(--text-muted)' }}>
                <span>Menor Nota</span>
                <TrendingDown size={16} style={{ color: '#fecaca' }} aria-hidden="true" />
              </div>
              <div className="mt-2 text-base font-semibold truncate" style={{ color: 'var(--text-primary)' }} title={stats.piorPrato?.prato}>
                {stats.piorPrato?.prato ?? '—'}
              </div>
              {stats.piorPrato && (
                <div className="mt-1 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {stats.piorPrato.media.toFixed(2)} ({stats.piorPrato.total} aval.)
                </div>
              )}
            </div>
          </div>

          {/* Gráficos: Distribuição 1–5 + Média por dia */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Gráfico de barras 1–5 */}
            <div className="p-6" style={cardStyle}>
              <h3 className="text-sm font-semibold uppercase tracking-[0.08em] mb-4" style={{ color: 'var(--text-muted)' }}>
                Distribuição de Notas (1 a 5)
              </h3>
              <div className="space-y-3">
                {[5, 4, 3, 2, 1].map(n => {
                  const count = stats.distribuicaoGeral[String(n)] ?? 0
                  const pct = stats.totalAvaliacoes > 0 ? Math.round((count / stats.totalAvaliacoes) * 100) : 0
                  const barWidth = Math.round((count / maxDistCount) * 100)
                  return (
                    <div key={n} className="flex items-center gap-3 text-sm">
                      <span className="w-12 inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {n}
                        <Star size={13} style={{ color: '#fde68a', fill: '#fde68a' }} aria-hidden="true" />
                      </span>
                      <div className="flex-1 h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(26, 48, 30, 0.08)' }}>
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: n >= 4 ? '#fde68a' : '#ffffff',
                          }}
                        />
                      </div>
                      <span className="w-16 text-right text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        {count} ({pct}%)
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Gráfico de linha: média por dia */}
            <div className="p-6" style={cardStyle}>
              <h3 className="text-sm font-semibold uppercase tracking-[0.08em] mb-4" style={{ color: 'var(--text-muted)' }}>
                Média por Dia
              </h3>
              {lineChart ? (
                <svg
                  viewBox={`0 0 ${lineChart.width} ${lineChart.height}`}
                  className="w-full h-[180px] overflow-visible"
                  role="img"
                  aria-label="Gráfico de linha da média diária de avaliações"
                >
                  {[1, 2, 3, 4, 5].map(val => {
                    const y = lineChart.padY + lineChart.usableH - ((val - 1) / 4) * lineChart.usableH
                    return (
                      <g key={val}>
                        <line
                          x1={lineChart.padX}
                          x2={lineChart.width - lineChart.padX}
                          y1={y}
                          y2={y}
                          stroke="rgba(26, 48, 30, 0.09)"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={lineChart.padX - 10}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="10"
                          fill="currentColor"
                          opacity="0.55"
                        >
                          {val}
                        </text>
                      </g>
                    )
                  })}

                  <path d={lineChart.areaPath} fill="rgba(196, 178, 94, 0.16)" />
                  <polyline
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={lineChart.polyline}
                  />

                  {lineChart.points.map(p => (
                    <g key={p.data}>
                      <circle cx={p.x} cy={p.y} r="4.5" fill="#fde68a" stroke="#FBFAF6" strokeWidth="1.5">
                        <title>{`${formatDateShort(p.data)}: média ${p.media.toFixed(2)} (${p.total} aval.)`}</title>
                      </circle>
                      <text
                        x={p.x}
                        y={lineChart.height - 2}
                        textAnchor="middle"
                        fontSize="10"
                        fill="currentColor"
                        opacity="0.6"
                      >
                        {formatDateShort(p.data)}
                      </text>
                    </g>
                  ))}
                </svg>
              ) : (
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  Sem série diária disponível.
                </p>
              )}
            </div>
          </div>

          {/* Tabela ordenável de pratos */}
          <div className="p-6 overflow-x-auto" style={cardStyle}>
            <h3 className="text-sm font-semibold uppercase tracking-[0.08em] mb-4" style={{ color: 'var(--text-muted)' }}>
              Avaliações por Prato
            </h3>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr style={{ color: 'var(--text-muted)' }}>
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
                    <td className="py-3 pr-4 font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {p.prato}
                    </td>
                    <td className="py-3 px-4" style={{ color: 'var(--text-muted)' }}>
                      {p.tipoRefeicao || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
                        <Star size={14} style={{ color: '#fde68a', fill: '#fde68a' }} aria-hidden="true" />
                        {p.media.toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3 px-4" style={{ color: 'var(--text-primary)' }}>
                      {p.total}
                    </td>
                    <td className="py-3 pl-4 text-xs" style={{ color: 'var(--text-muted)' }}>
                      {formatDateTimePtBr(p.ultimaAvaliacao)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
