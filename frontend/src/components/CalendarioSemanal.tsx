import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import {
  Apple,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Soup,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react'
import type { ItemCardapioResponse } from '../types'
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

function formatWeekRangePtBr(monday: Date): string {
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
  const monthFmt = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
  const mStart = monthFmt.format(monday).replace('.', '')
  const mEnd = monthFmt.format(sunday).replace('.', '')

  const dStart = String(monday.getDate()).padStart(2, '0')
  const dEnd = String(sunday.getDate()).padStart(2, '0')

  const yStart = monday.getFullYear()
  const yEnd = sunday.getFullYear()

  if (yStart !== yEnd) {
    return `${dStart} ${mStart} ${yStart} – ${dEnd} ${mEnd} ${yEnd}`
  }
  if (monday.getMonth() === sunday.getMonth()) {
    return `${dStart} – ${dEnd} ${mEnd} ${yEnd}`
  }
  return `${dStart} ${mStart} – ${dEnd} ${mEnd} ${yEnd}`
}

function getMealIcon(tipo: string) {
  const normalized = tipo
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

  if (normalized.includes('cafe')) return Coffee
  if (normalized.includes('almoco')) return Utensils
  if (normalized.includes('lanche') || normalized.includes('fruta')) return Apple
  if (normalized.includes('jantar') || normalized.includes('ceia') || normalized.includes('sopa')) {
    return Soup
  }
  return UtensilsCrossed
}

export default function CalendarioSemanal({
  refeicoesPorData = [],
  itensPorData = {},
  loading = false,
  onWeekRangeChange,
}: CalendarioSemanalProps) {
  const shouldReduceMotion = useReducedMotion()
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

  const weekHasAnyMeal = useMemo(
    () => weekDays.some(day => (mealsMap.get(day.iso)?.length ?? 0) > 0),
    [weekDays, mealsMap]
  )

  const weekKey = toIsoDateLocal(monday)
  const weekRangeLabel = useMemo(() => formatWeekRangePtBr(monday), [monday])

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
      id="cardapio-semana"
      aria-labelledby="calendario-semana-titulo"
      className="relative z-10 w-full py-24 md:py-32 border-0 shadow-none"
      style={{ backgroundColor: 'var(--cal-bg)' }}
    >
      {/* Semicírculos (180°) centralizados nas bordas esquerda e direita do calendário */}
      <div
        aria-hidden="true"
        className="cal-lights-layer absolute -top-40 -bottom-40 inset-x-0 pointer-events-none z-0"
      />

      <div className="relative z-10 w-full px-6 sm:px-10 lg:px-16 xl:px-24">
        {/* Cabeçalho editorial do calendário */}
        <div className="grid grid-cols-12 gap-y-6 items-end mb-8 md:mb-10">
          <div className="col-span-12 md:col-span-7">
            <h2
              id="calendario-semana-titulo"
              className="text-4xl sm:text-5xl md:text-6xl xl:text-[4rem] font-semibold tracking-[-0.02em] leading-[1.05] mb-6"
              style={{ fontFamily: 'var(--font-display)',color: 'var(--ed-ink)', }}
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
                className="grid grid-cols-1 md:grid-cols-7 gap-3"
              >
                {weekDays.map(day => {
                  const tipos = mealsMap.get(day.iso) ?? []

                  return (
                    <motion.button
                      key={day.iso}
                      type="button"
                      layoutId={shouldReduceMotion ? undefined : `dia-${day.iso}`}
                      role="gridcell"
                      aria-current={day.isToday ? 'date' : undefined}
                      aria-label={`${day.fullLabel}: ${
                        tipos.length > 0 ? tipos.join(', ') : 'sem refeições programadas'
                      }. Clique para ver e avaliar pratos.`}
                      onClick={e => {
                        triggerBtnRef.current = e.currentTarget
                        setDiaSelecionado(day.iso)
                      }}
                      className={`cal-day-card ${day.isToday ? 'is-today' : ''} text-left flex flex-row md:flex-col items-center md:items-stretch justify-between md:justify-start gap-4 md:gap-5 min-h-[72px] md:min-h-[214px] p-4 rounded-[14px] border-0 cursor-pointer`}
                    >
                      {/* Cabeçalho do dia */}
                      <div className="flex flex-row md:flex-col items-baseline md:items-start gap-2 md:gap-1">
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
                              className="inline-block w-2 h-2 rounded-full bg-[#C1D032]"
                              title="Hoje"
                            />
                          )}
                        </div>
                      </div>

                      {/* Lista de tipos de refeição */}
                      <div className="flex flex-wrap md:flex-col items-center md:items-stretch gap-1.5 flex-1 justify-end md:justify-start">
                        {loading ? (
                          <span className="text-xs text-[var(--ed-faint)]">...</span>
                        ) : tipos.length === 0 ? (
                          <span
                            aria-hidden="true"
                            className="text-base text-[var(--ed-faint)] select-none md:mt-1"
                          >
                            —
                          </span>
                        ) : (
                          tipos.map((tipo, index) => {
                            const MealIcon = getMealIcon(tipo)
                            return (
                              <motion.span
                                key={tipo}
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
                                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] border-0 bg-[var(--ed-chip-bg)] text-[0.8rem] font-medium text-[var(--ed-ink)] leading-snug"
                              >
                                <MealIcon
                                  size={13}
                                  strokeWidth={2}
                                  aria-hidden="true"
                                  className="shrink-0 text-[var(--ed-muted)]"
                                />
                                <span className="truncate">{tipo}</span>
                              </motion.span>
                            )
                          })
                        )}
                      </div>
                    </motion.button>
                  )
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          <ModalAvaliacaoDia
            dataIso={diaSelecionado}
            itensDia={diaSelecionado ? (itensPorData[diaSelecionado] ?? []) : []}
            onClose={handleCloseModal}
          />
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
