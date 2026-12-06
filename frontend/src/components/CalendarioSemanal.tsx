import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import type { ItemCardapioResponse } from '../types'
import { useAuth } from '../contexts/AuthContext'
import ModalAvaliacaoDia from './ModalAvaliacaoDia'

export interface RefeicoesDia {
  data: string // "YYYY-MM-DD"
  tiposRefeicao: string[]
}

interface CalendarioSemanalProps {
  refeicoesPorData?: RefeicoesDia[]
  itensPorData?: Record<string, ItemCardapioResponse[]>
  loading?: boolean
  onWeekRangeChange?: (de: string, ate: string) => void
  compact?: boolean
}

const DIAS_SEMANA_PT = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'] as const

function toIsoDateLocal(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getMondayOfWeek(baseDate: Date, weekOffset = 0): Date {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate())
  const day = d.getDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diffToMonday + weekOffset * 7)
  return d
}

function formatDateRangePtBr(startDate: Date, endDate: Date): string {
  const monthFmt = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
  const mStart = monthFmt.format(startDate).replace('.', '')
  const mEnd = monthFmt.format(endDate).replace('.', '')

  const dStart = String(startDate.getDate()).padStart(2, '0')
  const dEnd = String(endDate.getDate()).padStart(2, '0')

  const yStart = startDate.getFullYear()
  const yEnd = endDate.getFullYear()

  if (yStart !== yEnd) {
    return `${dStart} ${mStart} ${yStart} – ${dEnd} ${mEnd} ${yEnd}`
  }
  if (startDate.getMonth() === endDate.getMonth()) {
    return `${dStart} – ${dEnd} ${mEnd} ${yEnd}`
  }
  return `${dStart} ${mStart} – ${dEnd} ${mEnd} ${yEnd}`
}

function groupDishesByCategory(itens: ItemCardapioResponse[]): Array<{ categoria: string; pratos: string[] }> {
  const map = new Map<string, Set<string>>()
  for (const item of itens) {
    const cat = item.categoria?.trim() || 'Refeição'
    if (!map.has(cat)) map.set(cat, new Set())
    if (item.prato?.trim()) {
      map.get(cat)!.add(item.prato.trim())
    }
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }))
    .map(([categoria, set]) => ({
      categoria,
      pratos: Array.from(set),
    }))
}

export default function CalendarioSemanal({
  refeicoesPorData = [],
  itensPorData = {},
  loading = false,
  onWeekRangeChange,
  compact = false,
}: CalendarioSemanalProps) {
  const shouldReduceMotion = useReducedMotion()
  const { user } = useAuth()
  const podeAvaliar = !user
  const [weekOffset, setWeekOffset] = useState(0)
  const [direction, setDirection] = useState(1)
  const [diaSelecionado, setDiaSelecionado] = useState<string | null>(null)
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null)

  const todayIso = useMemo(() => toIsoDateLocal(new Date()), [])
  const monday = useMemo(() => getMondayOfWeek(new Date(), weekOffset), [weekOffset])

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
      const iso = toIsoDateLocal(date)
      return {
        iso,
        date,
        isWeekend: i >= 5,
        weekdayLabel: DIAS_SEMANA_PT[i],
        dayNumber: String(date.getDate()).padStart(2, '0'),
        fullLabel: new Intl.DateTimeFormat('pt-BR', {
          weekday: 'long',
          day: '2-digit',
          month: 'long',
        }).format(date),
        isToday: iso === todayIso,
      }
    })
  }, [monday, todayIso])

  const deIso = weekDays[0].iso
  const ateIso = weekDays[6].iso

  useEffect(() => {
    onWeekRangeChange?.(deIso, ateIso)
  }, [deIso, ateIso, onWeekRangeChange])

  const mealsMap = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const entry of refeicoesPorData) {
      const existing = map.get(entry.data) ?? []
      const merged = Array.from(new Set([...existing, ...entry.tiposRefeicao.filter(Boolean)]))
      map.set(entry.data, merged)
    }
    return map
  }, [refeicoesPorData])

  // Oculta sábado e domingo quando não houver refeições cadastradas/liberadas nesses dias
  const visibleDays = useMemo(
    () =>
      weekDays.filter(
        day =>
          !day.isWeekend ||
          (itensPorData[day.iso]?.length ?? 0) > 0 ||
          (mealsMap.get(day.iso)?.length ?? 0) > 0
      ),
    [weekDays, itensPorData, mealsMap]
  )

  const gridColsClass =
    visibleDays.length === 5
      ? 'md:grid-cols-5'
      : visibleDays.length === 6
        ? 'md:grid-cols-6'
        : 'md:grid-cols-7'

  const weekHasAnyMeal = useMemo(
    () => visibleDays.some(day => (mealsMap.get(day.iso)?.length ?? 0) > 0 || (itensPorData[day.iso]?.length ?? 0) > 0),
    [visibleDays, mealsMap, itensPorData]
  )

  const weekKey = toIsoDateLocal(monday)
  const weekRangeLabel = useMemo(() => {
    const first = visibleDays[0]?.date ?? weekDays[0].date
    const last = visibleDays[visibleDays.length - 1]?.date ?? weekDays[4].date
    return formatDateRangePtBr(first, last)
  }, [visibleDays, weekDays])

  function handlePrevWeek() {
    setDirection(-1)
    setWeekOffset(prev => prev - 1)
  }

  function handleNextWeek() {
    setDirection(1)
    setWeekOffset(prev => prev + 1)
  }

  function handleToday() {
    if (weekOffset === 0) return
    setDirection(weekOffset > 0 ? -1 : 1)
    setWeekOffset(0)
  }

  function handleCloseModal() {
    setDiaSelecionado(null)
    window.setTimeout(() => triggerBtnRef.current?.focus(), 40)
  }

  const slideVariants = {
    enter: (dir: number) => ({
      opacity: 0,
      x: shouldReduceMotion ? 0 : dir * 24,
    }),
    center: {
      opacity: 1,
      x: 0,
    },
    exit: (dir: number) => ({
      opacity: 0,
      x: shouldReduceMotion ? 0 : dir * -24,
    }),
  }

  return (
    <section
      id={compact ? undefined : 'cardapio-semana'}
      aria-labelledby="calendario-semana-titulo"
      className={`relative z-10 w-full border-0 shadow-none ${
        compact ? 'py-6 md:py-7' : 'py-24 md:py-32'
      }`}
      style={{ backgroundColor: 'var(--cal-bg)' }}
    >
      {/* Semicírculos (180°) centralizados nas bordas esquerda e direita do calendário */}
      <div
        aria-hidden="true"
        className="cal-lights-layer absolute -top-40 -bottom-40 inset-x-0 pointer-events-none z-0"
      />

      <div
        className={`relative z-10 w-full ${
          compact ? 'px-5 sm:px-7 lg:px-8' : 'px-6 sm:px-10 lg:px-16 xl:px-24'
        }`}
      >
        {/* Cabeçalho editorial do calendário */}
        <div
          className={`grid grid-cols-12 items-end ${
            compact ? 'gap-y-3 mb-5' : 'gap-y-6 mb-8 md:mb-10'
          }`}
        >
          <div className="col-span-12 md:col-span-7">
            <h2
              id="calendario-semana-titulo"
              className={
                compact
                  ? 'text-2xl sm:text-3xl md:text-4xl font-semibold tracking-[-0.02em] leading-[1.08] mb-2'
                  : 'text-4xl sm:text-5xl md:text-6xl xl:text-[4rem] font-semibold tracking-[-0.02em] leading-[1.05] mb-6'
              }
              style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}
            >
              Cardápio da semana
            </h2>
            <p className="text-sm md:text-[0.95rem] font-medium tracking-[0.01em] text-[var(--ed-muted)]">
              {weekRangeLabel}
            </p>
          </div>

          <div className="col-span-12 md:col-span-5 flex items-center md:justify-end gap-2">
            <button
              type="button"
              onClick={handleToday}
              disabled={weekOffset === 0}
              className="cal-nav-btn h-[38px] px-4 rounded-[10px] text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Hoje
            </button>

            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevWeek}
                aria-label="Semana anterior"
                className="cal-nav-btn w-[38px] h-[38px] inline-flex items-center justify-center rounded-[10px] cursor-pointer"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleNextWeek}
                aria-label="Próxima semana"
                className="cal-nav-btn w-[38px] h-[38px] inline-flex items-center justify-center rounded-[10px] cursor-pointer"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Grade semanal 7 colunas sem bordas */}
        <LayoutGroup id="calendario-modal-shared">
          <div className="overflow-visible py-1">
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.div
                key={weekKey}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.25, ease: 'easeOut' }}
                role="grid"
                aria-label={`Cardápio da semana de ${weekRangeLabel}`}
                className={`grid grid-cols-1 ${gridColsClass} gap-3`}
              >
                {visibleDays.map(day => {
                  const itensDia = itensPorData[day.iso] ?? []
                  const gruposDia = groupDishesByCategory(itensDia)
                  const tipos = mealsMap.get(day.iso) ?? []

                  const resumoDia =
                    gruposDia.length > 0
                      ? gruposDia.map(g => `${g.categoria}: ${g.pratos.join(', ')}`).join('; ')
                      : tipos.length > 0
                        ? tipos.join(', ')
                        : 'sem refeições programadas'

                  const cardClassName = `cal-day-card ${day.isToday ? 'is-today' : ''} min-w-0 overflow-hidden text-left flex flex-col items-stretch justify-start rounded-[14px] border-0 ${
                    podeAvaliar ? 'cursor-pointer' : 'cursor-default'
                  } ${
                    compact
                      ? 'gap-3 min-h-[104px] md:min-h-[188px] p-3'
                      : 'gap-4 min-h-[120px] md:min-h-[240px] p-4'
                  }`

                  const cardContent = (
                    <>
                      {/* Cabeçalho do dia */}
                      <div className="flex flex-row md:flex-col items-baseline md:items-start gap-2 md:gap-1 min-w-0">
                        <span className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[var(--ed-muted)]">
                          {day.weekdayLabel}
                        </span>

                        <div className="flex items-center gap-2">
                          <span
                            className="text-xl md:text-2xl font-semibold tracking-[-0.02em] leading-none"
                            style={{
                              fontFamily: 'var(--font-display)',
                              color: day.isToday ? 'var(--cal-today-num)' : 'var(--ed-ink)',
                            }}
                          >
                            {day.dayNumber}
                          </span>
                          {day.isToday && (
                            <span
                              aria-hidden="true"
                              className="inline-block w-2 h-2 rounded-full bg-[#C1D032] has-semi-tooltip has-semi-tooltip-center"
                              data-tooltip="Hoje"
                            />
                          )}
                        </div>
                      </div>

                      {/* Pratos agrupados por categoria */}
                      <div className="flex flex-col items-stretch gap-2 flex-1 justify-start min-w-0 w-full">
                        {loading ? (
                          <span className="text-xs text-[var(--ed-faint)]">...</span>
                        ) : gruposDia.length === 0 ? (
                          <span
                            aria-hidden="true"
                            className="text-base text-[var(--ed-faint)] select-none md:mt-1"
                          >
                            —
                          </span>
                        ) : (
                          gruposDia.map((grupo, index) => (
                            <motion.div
                              key={grupo.categoria}
                              initial={{
                                opacity: 0,
                                y: shouldReduceMotion ? 0 : 6,
                              }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                duration: 0.2,
                                delay: shouldReduceMotion ? 0 : index * 0.03,
                                ease: 'easeOut',
                              }}
                              className="min-w-0 w-full flex flex-col gap-1 px-2.5 py-2 rounded-[10px] border-0 bg-[var(--ed-chip-bg)]"
                            >
                              <span className="text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-[var(--ed-muted)] leading-tight break-words">
                                {grupo.categoria}
                              </span>
                              <div className="flex flex-col gap-0.5 min-w-0">
                                {grupo.pratos.map(nomePrato => (
                                  <span
                                    key={nomePrato}
                                    className="text-[0.8rem] font-semibold text-[var(--ed-ink)] leading-snug break-words"
                                  >
                                    {nomePrato}
                                  </span>
                                ))}
                              </div>
                            </motion.div>
                          ))
                        )}
                      </div>
                    </>
                  )

                  return podeAvaliar ? (
                    <motion.button
                      key={day.iso}
                      type="button"
                      layoutId={shouldReduceMotion ? undefined : `dia-${day.iso}`}
                      role="gridcell"
                      aria-current={day.isToday ? 'date' : undefined}
                      aria-label={`${day.fullLabel}: ${resumoDia}. Clique para ver e avaliar pratos.`}
                      onClick={e => {
                        triggerBtnRef.current = e.currentTarget
                        setDiaSelecionado(day.iso)
                      }}
                      className={cardClassName}
                    >
                      {cardContent}
                    </motion.button>
                  ) : (
                    <motion.div
                      key={day.iso}
                      role="gridcell"
                      aria-current={day.isToday ? 'date' : undefined}
                      aria-label={`${day.fullLabel}: ${resumoDia}.`}
                      className={cardClassName}
                    >
                      {cardContent}
                    </motion.div>
                  )
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          {podeAvaliar && (
            <ModalAvaliacaoDia
              dataIso={diaSelecionado}
              itensDia={diaSelecionado ? (itensPorData[diaSelecionado] ?? []) : []}
              onClose={handleCloseModal}
            />
          )}
        </LayoutGroup>

        {/* Mensagem neutra quando toda a semana está vazia */}
        {!loading && !weekHasAnyMeal && (
          <p className="mt-5 text-sm text-[var(--ed-muted)]">
            Nenhuma refeição programada nesta semana.
          </p>
        )}
      </div>
    </section>
  )
}
