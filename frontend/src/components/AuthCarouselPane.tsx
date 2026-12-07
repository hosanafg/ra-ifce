import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'

export interface CarouselSlide {
  id: string
  titulo: string
  descricao: string
  /**
   * Caminho da imagem de fundo deste slide (ex.: '/images/slide-estoquista.jpg').
   * Deixe como null para manter o espaço em branco reservado até trocar as imagens.
   */
  imageSrc: string | null
  imageAlt?: string
}

// Mesmo conteúdo e mesma ordem dos cards da homepage (FluxoCozinhaSection)
export const CAROUSEL_SLIDES: CarouselSlide[] = [
  {
    id: 'estoquista',
    titulo: 'Estoquista (PEPS)',
    descricao:
      'Cadastro de alimentos, emissão e baixa de notas de entrada com lote e validade.',
    imageSrc: null,
  },
  {
    id: 'nutricionista',
    titulo: 'Nutricionista',
    descricao:
      'Fichas técnicas por kg, disponibilidade em estoque e planejamento de cardápios semanais.',
    imageSrc: null,
  },
  {
    id: 'retiradas',
    titulo: 'Notas de Retirada',
    descricao: 'Conferência e confirmação de saída do estoque.',
    imageSrc: null,
  },
  {
    id: 'aluno',
    titulo: 'Aluno',
    descricao: 'Avaliar os pratos e deixar comentários.',
    imageSrc: null,
  },
]

export default function AuthCarouselPane() {
  const shouldReduceMotion = useReducedMotion()
  const [slideIndex, setSlideIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [isPaused, setIsPaused] = useState(false)

  const currentSlide = CAROUSEL_SLIDES[slideIndex]

  useEffect(() => {
    if (shouldReduceMotion || isPaused) return
    const timer = window.setInterval(() => {
      setDirection(1)
      setSlideIndex(prev => (prev + 1) % CAROUSEL_SLIDES.length)
    }, 7000)
    return () => window.clearInterval(timer)
  }, [shouldReduceMotion, isPaused])

  function handlePrevSlide() {
    setDirection(-1)
    setSlideIndex(prev => (prev - 1 + CAROUSEL_SLIDES.length) % CAROUSEL_SLIDES.length)
  }

  function handleNextSlide() {
    setDirection(1)
    setSlideIndex(prev => (prev + 1) % CAROUSEL_SLIDES.length)
  }

  function handleGoToSlide(index: number) {
    if (index === slideIndex) return
    setDirection(index > slideIndex ? 1 : -1)
    setSlideIndex(index)
  }

  return (
    <aside
      aria-label="Destaques do sistema"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="login-carousel-pane relative flex flex-col justify-between min-h-[420px] lg:min-h-full overflow-hidden"
    >
      {/* Espaço reservado para troca de imagens do carrossel */}
      <div className="relative flex-1 min-h-[180px] lg:min-h-[260px] w-full">
        {currentSlide.imageSrc && (
          <img
            src={currentSlide.imageSrc}
            alt={currentSlide.imageAlt ?? currentSlide.titulo}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
      </div>

      {/* Conteúdo do carrossel na base */}
      <div className="relative z-10 px-8 sm:px-10 lg:px-14 pb-10 lg:pb-14 pt-6">
        <div className="min-h-[120px] sm:min-h-[136px] flex items-end">
          <AnimatePresence mode="wait" initial={false}>
            <motion.blockquote
              key={currentSlide.id}
              initial={{
                opacity: 0,
                x: shouldReduceMotion ? 0 : direction * 18,
              }}
              animate={{ opacity: 1, x: 0 }}
              exit={{
                opacity: 0,
                x: shouldReduceMotion ? 0 : direction * -18,
              }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="text-2xl sm:text-3xl lg:text-[2rem] font-semibold tracking-[-0.02em] leading-[1.22] max-w-[26ch] m-0"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--login-carousel-ink)',
              }}
            >
              {currentSlide.descricao}
            </motion.blockquote>
          </AnimatePresence>
        </div>

        <div className="mt-8 flex items-end justify-between gap-4">
          <div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`meta-${currentSlide.id}`}
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <p
                  className="text-lg sm:text-xl font-semibold tracking-[-0.01em] leading-snug"
                  style={{
                    fontFamily: 'var(--font-display)',
                    color: 'var(--login-carousel-ink)',
                  }}
                >
                  {currentSlide.titulo}
                </p>
                <p
                  className="text-xs sm:text-sm font-medium mt-0.5"
                  style={{ color: 'var(--login-carousel-muted)' }}
                >
                  Fluxo da Cozinha · {String(slideIndex + 1).padStart(2, '0')} /{' '}
                  {String(CAROUSEL_SLIDES.length).padStart(2, '0')}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Indicadores de slide */}
            <div className="mt-4 flex items-center gap-2" role="tablist" aria-label="Slides">
              {CAROUSEL_SLIDES.map((slide, idx) => {
                const isCurrent = idx === slideIndex
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`Ir para slide ${idx + 1}: ${slide.titulo}`}
                    onClick={() => handleGoToSlide(idx)}
                    className="h-1.5 rounded-full border-0 p-0 cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032]"
                    style={{
                      width: isCurrent ? '24px' : '8px',
                      backgroundColor: isCurrent
                        ? 'var(--login-dot-active)'
                        : 'var(--login-dot-idle)',
                    }}
                  />
                )
              })}
            </div>
          </div>

          {/* Setas de navegação do carrossel */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePrevSlide}
              aria-label="Slide anterior"
              className="login-carousel-arrow"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNextSlide}
              aria-label="Próximo slide"
              className="login-carousel-arrow"
            >
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}
