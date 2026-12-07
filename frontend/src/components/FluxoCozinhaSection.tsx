import React, { useEffect, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { ClipboardCheck, GraduationCap, Package, UtensilsCrossed } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface FluxoPanel {
  id: string
  titulo: string
  descricao: string
  Icon: LucideIcon
  iconColorIdle: string
  iconColorActive: string
}

interface FluxoCozinhaSectionProps {
  footer?: React.ReactNode
}

const PAINEIS: FluxoPanel[] = [
  {
    id: 'estoquista',
    titulo: 'Estoquista (PEPS)',
    descricao:
      'Cadastro de alimentos, emissão e baixa de notas de entrada com lote e validade.',
    Icon: Package,
    iconColorIdle: 'var(--fluxo-icon-idle-1, #1A301E)',
    iconColorActive: 'var(--fluxo-icon-active-1, #1A301E)',
  },
  {
    id: 'nutricionista',
    titulo: 'Nutricionista',
    descricao:
      'Fichas técnicas por kg, disponibilidade em estoque e planejamento de cardápios semanais.',
    Icon: UtensilsCrossed,
    iconColorIdle: 'var(--fluxo-icon-idle-2, #581F0B)',
    iconColorActive: 'var(--fluxo-icon-active-2, #581F0B)',
  },
  {
    id: 'retiradas',
    titulo: 'Notas de Retirada',
    descricao: 'Conferência e confirmação de saída do estoque.',
    Icon: ClipboardCheck,
    iconColorIdle: 'var(--fluxo-icon-idle-3, #1A301E)',
    iconColorActive: 'var(--fluxo-icon-active-3, #1A301E)',
  },
  {
    id: 'aluno',
    titulo: 'Aluno',
    descricao: 'Avaliar os pratos e deixar comentários.',
    Icon: GraduationCap,
    iconColorIdle: 'var(--fluxo-icon-idle-4, #581F0B)',
    iconColorActive: 'var(--fluxo-icon-active-4, #581F0B)',
  },
]

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  )

  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)')
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    setIsDesktop(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return isDesktop
}

export default function FluxoCozinhaSection({ footer }: FluxoCozinhaSectionProps) {
  const shouldReduceMotion = useReducedMotion()
  const isDesktop = useIsDesktop()

  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [toggledId, setToggledId] = useState<string | null>(null)

  const activeId = hoveredId ?? focusedId ?? toggledId
  const isAnyActive = activeId !== null

  const layoutTransition = shouldReduceMotion
    ? { duration: 0 }
    : isAnyActive
      ? { type: 'spring' as const, stiffness: 220, damping: 28 }
      : { duration: 0.2, ease: 'easeOut' as const }

  function handleKeyDown(e: React.KeyboardEvent<HTMLElement>, id: string) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setToggledId(prev => (prev === id ? null : id))
    } else if (e.key === 'Escape') {
      setToggledId(null)
      setFocusedId(null)
      setHoveredId(null)
    }
  }

  return (
    <section
      aria-label="Fluxo da Cozinha"
      className="relative w-full flex flex-col border-0 shadow-none select-none pt-6 md:pt-8"
      style={{
        backgroundColor: 'var(--fluxo-bg, var(--bg))',
        fontFamily: "var(--font-base, 'Nunito Sans', 'Nunito', sans-serif)",
      }}
    >
      <h2 className="sr-only">Fluxo da Cozinha</h2>

      <div className="w-full px-6 sm:px-10 lg:px-16 xl:px-24 pb-16 md:pb-24">
        <div className="flex flex-col md:flex-row gap-3 w-full">
          <LayoutGroup id="fluxo-cozinha-paineis">
            {PAINEIS.map(panel => {
              const isActive = activeId === panel.id
              const Icon = panel.Icon

              const targetFlexGrow = !isDesktop
                ? 0
                : shouldReduceMotion
                  ? 1
                  : isActive
                    ? 1.8
                    : 1

              return (
                <motion.article
                  key={panel.id}
                  layout={!shouldReduceMotion}
                  transition={{ layout: layoutTransition }}
                  style={{
                    flexGrow: targetFlexGrow,
                    flexShrink: 1,
                    flexBasis: isDesktop ? 0 : 'auto',
                    backgroundColor: isActive
                      ? 'var(--fluxo-card-hover, rgba(26, 48, 30, 0.08))'
                      : 'var(--fluxo-card-bg, var(--bg))',
                    transition: 'background-color 200ms ease-out',
                  }}
                  tabIndex={0}
                  role="button"
                  aria-expanded={isActive}
                  aria-controls={`fluxo-desc-${panel.id}`}
                  onPointerEnter={e => {
                    if (e.pointerType === 'mouse') {
                      setHoveredId(panel.id)
                    }
                  }}
                  onPointerLeave={e => {
                    if (e.pointerType === 'mouse') {
                      setHoveredId(prev => (prev === panel.id ? null : prev))
                      setToggledId(prev => (prev === panel.id ? null : prev))
                    }
                  }}
                  onClick={() => {
                    setToggledId(prev => (prev === panel.id ? null : panel.id))
                  }}
                  onFocus={e => {
                    if (e.currentTarget.matches(':focus-visible')) {
                      setFocusedId(panel.id)
                    }
                  }}
                  onBlur={() => {
                    setFocusedId(prev => (prev === panel.id ? null : prev))
                  }}
                  onKeyDown={e => handleKeyDown(e, panel.id)}
                  className="relative isolate min-h-[168px] md:min-h-0 md:h-[300px] w-full rounded-[14px] overflow-hidden border-0 shadow-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032]"
                >
                  {/* Conteúdo central (ícone, título e descrição revelada) */}
                  <motion.div
                    layout={shouldReduceMotion ? false : 'position'}
                    transition={{ layout: layoutTransition }}
                    className="relative z-20 flex flex-col items-center justify-center h-full w-full px-5 md:px-6 py-6 text-center"
                  >
                    <motion.div
                      animate={{
                        y: isActive && !shouldReduceMotion ? -6 : 0,
                      }}
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : isActive
                            ? { duration: 0.24, ease: 'easeOut' }
                            : { duration: 0.2, ease: 'easeOut' }
                      }
                      className="flex flex-col items-center"
                    >
                      <Icon
                        size={48}
                        strokeWidth={1.6}
                        aria-hidden="true"
                        style={{
                          color: isActive ? panel.iconColorActive : panel.iconColorIdle,
                          transition: 'color 200ms ease-out',
                        }}
                        className="mb-3 shrink-0 w-10 h-10 md:w-12 md:h-12"
                      />

                      <h3
                        className="text-xl sm:text-2xl font-semibold tracking-tight transition-all duration-200"
                        style={{
                          color: isActive
                            ? 'var(--fluxo-ink-active, var(--text))'
                            : 'var(--fluxo-ink-idle, var(--text))',
                          opacity: isActive ? 1 : 0.85,
                        }}
                      >
                        {panel.titulo}
                      </h3>
                    </motion.div>

                    <AnimatePresence>
                      {isActive && (
                        <motion.p
                          id={`fluxo-desc-${panel.id}`}
                          initial={{
                            opacity: 0,
                            y: shouldReduceMotion ? 0 : 6,
                          }}
                          animate={{
                            opacity: 1,
                            y: 0,
                            transition: {
                              duration: shouldReduceMotion ? 0.2 : 0.24,
                              delay: shouldReduceMotion ? 0 : 0.06,
                              ease: 'easeOut',
                            },
                          }}
                          exit={{
                            opacity: 0,
                            y: shouldReduceMotion ? 0 : 4,
                            transition: {
                              duration: 0.16,
                              ease: 'easeOut',
                            },
                          }}
                          className="mt-2 max-w-[32ch] text-sm sm:text-[15px] leading-[1.55] font-normal text-center"
                          style={{ color: 'var(--fluxo-desc-active, var(--text))' }}
                        >
                          {panel.descricao}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </motion.div>
                </motion.article>
              )
            })}
          </LayoutGroup>
        </div>
      </div>

      {footer && <div className="w-full mt-auto">{footer}</div>}
    </section>
  )
}
