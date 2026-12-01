import { useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Apple,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Soup,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react'

export interface RefeicoesDia {
  data: string // "YYYY-MM-DD"
  tiposRefeicao: string[]
}

interface CalendarioSemanalProps {
  refeicoesPorData?: RefeicoesDia[]
  loading?: boolean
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
  const day = d.getDay() // 0 = dom, 1 = seg, ..., 6 = sáb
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
  loading = false,
}: CalendarioSemanalProps) {
  const shouldReduceMotion = useReducedMotion()
  const [weekOffset, setWeekOffset] = useState(0)
  const [direction, setDirection] = useState(1)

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
      className="w-full py-16 md:py-24"
    >
      <div className="max-w-[1200px] mx-auto px-6 md:px-10">
        {/* Cabeçalho editorial do calendário */}
        <div className="grid grid-cols-12 gap-y-6 items-end mb-8 md:mb-10">
          <div className="col-span-12 md:col-span-7">
            <h2
              id="calendario-semana-titulo"
              className="text-3xl md:text-[2.125rem] font-semibold tracking-[-0.025em] leading-[1.15] text-[var(--ed-ink)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Cardápio da semana
            </h2>
            <p className="mt-2 text-sm md:text-[0.95rem] font-medium tracking-[0.01em] text-[var(--ed-muted)]">
              {weekRangeLabel}
            </p>
          </div>

          <div className="col-span-12 md:col-span-5 flex items-center md:justify-end gap-2">
            <button
              type="button"
              onClick={handleToday}
              disabled={weekOffset === 0}
              className="h-[38px] px-3.5 rounded-[10px] border border-[var(--ed-border)] bg-transparent text-sm font-medium text-[var(--ed-ink)] transition-all duration-150 ease-out hover:bg-[var(--ed-hover)] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ed-bg)] cursor-pointer"
            >
              Hoje
            </button>

            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevWeek}
                aria-label="Semana anterior"
                className="w-[38px] h-[38px] inline-flex items-center justify-center rounded-[10px] border border-[var(--ed-border)] bg-transparent text-[var(--ed-ink)] transition-all duration-150 ease-out hover:bg-[var(--ed-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ed-bg)] cursor-pointer"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleNextWeek}
                aria-label="Próxima semana"
                className="w-[38px] h-[38px] inline-flex items-center justify-center rounded-[10px] border border-[var(--ed-border)] bg-transparent text-[var(--ed-ink)] transition-all duration-150 ease-out hover:bg-[var(--ed-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ed-bg)] cursor-pointer"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Grade semanal 7 colunas (empilha em lista no mobile) */}
        <div className="overflow-hidden">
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
              className="grid grid-cols-1 md:grid-cols-7 gap-2.5"
            >
              {weekDays.map(day => {
                const tipos = mealsMap.get(day.iso) ?? []

                return (
                  <div
                    key={day.iso}
                    role="gridcell"
                    tabIndex={0}
                    aria-current={day.isToday ? 'date' : undefined}
                    aria-label={`${day.fullLabel}: ${
                      tipos.length > 0 ? tipos.join(', ') : 'sem refeições programadas'
                    }`}
                    className="group flex flex-row md:flex-col items-center md:items-stretch justify-between md:justify-start gap-4 md:gap-5 min-h-[68px] md:min-h-[210px] p-4 rounded-[10px] border border-[var(--ed-border)] bg-[var(--ed-surface)] transition-colors duration-150 ease-out hover:bg-[var(--ed-hover)] hover:border-[var(--ed-border-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ed-bg)]"
                  >
                    {/* Cabeçalho do dia */}
                    <div
                      className={`flex flex-row md:flex-col items-baseline md:items-start gap-2 md:gap-1 pb-0 md:pb-3 md:border-b ${
                        day.isToday
                          ? 'md:border-[#C1D032]'
                          : 'md:border-[var(--ed-border-subtle)]'
                      }`}
                    >
                      <span className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[var(--ed-muted)]">
                        {day.weekdayLabel}
                      </span>

                      <div className="flex items-center gap-2">
                        <span
                          className="text-xl md:text-2xl font-semibold tracking-[-0.02em] leading-none text-[var(--ed-ink)]"
                          style={{ fontFamily: 'var(--font-display)' }}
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
                              animate={{
                                opacity: 1,
                                y: 0,
                              }}
                              transition={{
                                duration: 0.2,
                                delay: shouldReduceMotion ? 0 : index * 0.03,
                                ease: 'easeOut',
                              }}
                              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] border border-[var(--ed-border-subtle)] bg-[var(--ed-chip-bg)] text-[0.8rem] font-medium text-[var(--ed-ink)] leading-snug"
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
                  </div>
                )
              })}
            </motion.div>
          </AnimatePresence>
        </div>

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
