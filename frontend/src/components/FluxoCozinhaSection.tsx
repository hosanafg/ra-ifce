import React, { useEffect, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { ClipboardCheck, Package, UtensilsCrossed } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface FluxoPanel {
  id: string
  titulo: string
  descricao: string
  Icon: LucideIcon
  iconColorIdle: string
  iconColorActive: string
  gradient: string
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
    iconColorIdle: 'var(--fluxo-icon-idle-1, #C1D032)',
    iconColorActive: 'var(--fluxo-icon-active-1, #C1D032)',
    gradient: 'var(--fluxo-card-1, linear-gradient(165deg, #162B1B 0%, #1B3420 55%, #203D25 100%))',
  },
  {
    id: 'nutricionista',
    titulo: 'Nutricionista',
    descricao:
      'Fichas técnicas por kg, disponibilidade em estoque e planejamento de cardápios semanais.',
    Icon: UtensilsCrossed,
    iconColorIdle: 'var(--fluxo-icon-idle-2, #D7DC9A)',
    iconColorActive: 'var(--fluxo-icon-active-2, #D7DC9A)',
    gradient: 'var(--fluxo-card-2, linear-gradient(165deg, #0E1B12 0%, #122317 55%, #162B1B 100%))',
  },
  {
    id: 'retiradas',
    titulo: 'Notas de Retirada',
    descricao: 'Conferência e confirmação de saída do estoque.',
    Icon: ClipboardCheck,
    iconColorIdle: 'var(--fluxo-icon-idle-3, #C1D032)',
    iconColorActive: 'var(--fluxo-icon-active-3, #C1D032)',
    gradient: 'var(--fluxo-card-3, linear-gradient(165deg, #162B1B 0%, #1C3621 55%, #224027 100%))',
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
      className="relative w-full min-h-screen h-screen flex flex-col md:flex-row gap-0 overflow-hidden border-0 shadow-none select-none"
      style={{
        backgroundColor: 'var(--fluxo-bg, #1A301E)',
        fontFamily: "var(--font-base, 'Nunito Sans', 'Nunito', sans-serif)",
      }}
    >
      <h2 className="sr-only">Fluxo da Cozinha</h2>

      <LayoutGroup id="fluxo-cozinha-paineis">
        {PAINEIS.map(panel => {
          const isActive = activeId === panel.id
          const Icon = panel.Icon

          const targetFlexGrow = shouldReduceMotion
            ? 1
            : isActive
              ? isDesktop
                ? 2.2
                : 1.55
              : 1

          return (
            <motion.article
              key={panel.id}
              layout={!shouldReduceMotion}
              transition={{ layout: layoutTransition }}
              style={{
                flexGrow: targetFlexGrow,
                flexShrink: 1,
                flexBasis: 0,
                background: panel.gradient,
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
              className="fluxo-col-fade relative isolate min-h-[33.333vh] md:min-h-0 h-full w-full overflow-hidden border-0 shadow-none cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#C1D032]"
            >
              {/* Textura de papel a 25% de opacidade no modo overlay */}
              <motion.div
                aria-hidden="true"
                animate={{
                  scale: isActive && !shouldReduceMotion ? 1.04 : 1,
                }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : isActive
                      ? { duration: 0.4, ease: 'easeOut' }
                      : { duration: 0.2, ease: 'easeOut' }
                }
                className="absolute inset-0 pointer-events-none bg-cover bg-center"
                style={{
                  backgroundImage: "url('/images/textura-papel.jpg')",
                  opacity: 0.25,
                  mixBlendMode: 'overlay',
                }}
              />

              {/* CARDS COZINHA
              Overlay semitransparente com fade vertical suave no topo */}

              <AnimatePresence>
                {isActive && (
                  <motion.div
                    aria-hidden="true"
                    initial={{
                      opacity: 0,
                      y: shouldReduceMotion ? 0 : '100%',
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: {
                        duration: shouldReduceMotion ? 0.2 : 0.28,
                        ease: 'easeOut',
                      },
                    }}
                    exit={{
                      opacity: 0,
                      y: shouldReduceMotion ? 0 : '100%',
                      transition: {
                        duration: 0.2,
                        ease: 'easeOut',
                      },
                    }}
                    className="absolute inset-0 pointer-events-none z-10"
                    style={{
                      backgroundColor: 'var(--fluxo-overlay-bg, rgba(26, 48, 30, 0.72))',
                      WebkitMaskImage:
                        'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,.08) 8%, rgba(0,0,0,.25) 18%, rgba(0,0,0,.5) 30%, rgba(0,0,0,.78) 42%, rgba(0,0,0,.95) 54%, #000 62%)',
                      maskImage:
                        'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,.08) 8%, rgba(0,0,0,.25) 18%, rgba(0,0,0,.5) 30%, rgba(0,0,0,.78) 42%, rgba(0,0,0,.95) 54%, #000 62%)',
                    }}
                  />
                )}
              </AnimatePresence>

              {/* Conteúdo central (ícone, título e descrição revelada) */}
              <motion.div
                layout={shouldReduceMotion ? false : 'position'}
                transition={{ layout: layoutTransition }}
                className="relative z-20 flex flex-col items-center justify-center h-full w-full px-6 md:px-10 pb-14 md:pb-16 text-center"
              >
                <motion.div
                  animate={{
                    y: isActive && !shouldReduceMotion ? -12 : 0,
                  }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : isActive
                        ? { duration: 0.28, ease: 'easeOut' }
                        : { duration: 0.2, ease: 'easeOut' }
                  }
                  className="flex flex-col items-center"
                >
                  <Icon
                    size={72}
                    strokeWidth={1.6}
                    aria-hidden="true"
                    style={{
                      color: isActive ? panel.iconColorActive : panel.iconColorIdle,
                      transition: 'color 200ms ease-out',
                    }}
                    className="mb-4 shrink-0 w-14 h-14 md:w-[72px] md:h-[72px]"
                  />

                  <h3
                    className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight transition-all duration-200"
                    style={{
                      color: isActive
                        ? 'var(--fluxo-ink-active, #D7DC9A)'
                        : 'var(--fluxo-ink-idle, #D7DC9A)',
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
                        y: shouldReduceMotion ? 0 : 8,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        transition: {
                          duration: shouldReduceMotion ? 0.2 : 0.26,
                          delay: shouldReduceMotion ? 0 : 0.08,
                          ease: 'easeOut',
                        },
                      }}
                      exit={{
                        opacity: 0,
                        y: shouldReduceMotion ? 0 : 6,
                        transition: {
                          duration: 0.18,
                          ease: 'easeOut',
                        },
                      }}
                      className="mt-2 max-w-[36ch] text-[18px] leading-[1.6] font-normal text-center"
                      style={{ color: 'var(--fluxo-desc-active, #D7DC9A)' }}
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

      {footer && (
        <div className="absolute bottom-0 inset-x-0 z-30">
          {footer}
        </div>
      )}
    </section>
  )
}
