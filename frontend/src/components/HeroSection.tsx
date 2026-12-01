import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Moon, Sun } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'

const NOISE_SVG_DATA_URI = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`

export default function HeroSection() {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const shouldReduceMotion = useReducedMotion()
  const [imgSrc, setImgSrc] = useState('/images/landingpage.png')
  const [imgHidden, setImgHidden] = useState(false)

  function handleImageError() {
    if (imgSrc === '/images/landingpage.png') {
      setImgSrc('/images/landingpage.jpg')
    } else {
      setImgHidden(true)
    }
  }

  return (
    <section
      aria-label="Apresentação Cozinha e Estoque"
      className="hero-section relative min-h-screen w-full overflow-hidden flex items-stretch"
    >
      {/* Luz semicircular — canto superior direito (~60vw) */}
      <motion.div
        aria-hidden="true"
        animate={
          shouldReduceMotion
            ? undefined
            : { opacity: [0.85, 1, 0.85], scale: [1, 1.05, 1] }
        }
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 8, repeat: Infinity, ease: 'easeInOut' }
        }
        className="hero-glow-tr absolute top-0 right-0 w-[60vw] h-[60vw] min-w-[420px] min-h-[420px] origin-top-right pointer-events-none z-0"
      />

      {/* Luz semicircular — canto inferior esquerdo (~55vw), alternando fase */}
      <motion.div
        aria-hidden="true"
        animate={
          shouldReduceMotion
            ? undefined
            : { opacity: [1, 0.85, 1], scale: [1.05, 1, 1.05] }
        }
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 8, repeat: Infinity, ease: 'easeInOut' }
        }
        className="hero-glow-bl absolute bottom-0 left-0 w-[55vw] h-[55vw] min-w-[380px] min-h-[380px] origin-bottom-left pointer-events-none z-0"
      />

      {/* Textura fina de ruído (grão) para suavizar degradês */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-[1] opacity-[0.05]"
        style={{
          backgroundImage: NOISE_SVG_DATA_URI,
          backgroundRepeat: 'repeat',
          backgroundSize: '180px 180px',
        }}
      />

      {/* Botões flutuantes de login e tema (canto superior direito) */}
      <nav
        aria-label="Ações de acesso e tema"
        className="absolute top-6 right-5 sm:right-8 z-30 flex items-center gap-2.5 sm:gap-3"
      >
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
          title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
          className="hero-glass-btn w-[44px] h-[44px] rounded-full inline-flex items-center justify-center cursor-pointer"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={theme}
              initial={{
                opacity: 0,
                rotate: shouldReduceMotion ? 0 : -90,
                scale: shouldReduceMotion ? 1 : 0.8,
              }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{
                opacity: 0,
                rotate: shouldReduceMotion ? 0 : 90,
                scale: shouldReduceMotion ? 1 : 0.8,
              }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="inline-flex items-center justify-center"
            >
              {theme === 'dark' ? (
                <Sun size={18} aria-hidden="true" />
              ) : (
                <Moon size={18} aria-hidden="true" />
              )}
            </motion.span>
          </AnimatePresence>
        </button>

        {user ? (
          <Link
            to="/painel"
            className="hero-glass-btn-accent group h-[44px] px-5 rounded-[10px] text-sm font-medium no-underline inline-flex items-center justify-center gap-2"
          >
            <span>Acessar Painel</span>
            <ArrowRight
              size={16}
              aria-hidden="true"
              className="transition-transform duration-150 ease-out group-hover:translate-x-[3px]"
            />
          </Link>
        ) : (
          <>
            <Link
              to="/login"
              className="hero-glass-btn h-[44px] px-4 sm:px-5 rounded-[10px] text-sm font-medium no-underline inline-flex items-center justify-center"
            >
              Entrar
            </Link>
            <Link
              to="/registrar"
              className="hero-glass-btn-accent group h-[44px] px-4 sm:px-5 rounded-[10px] text-sm font-medium no-underline inline-flex items-center justify-center gap-2"
            >
              <span>Criar Conta</span>
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform duration-150 ease-out group-hover:translate-x-[3px]"
              />
            </Link>
          </>
        )}
      </nav>

      {/* Grid de 3 colunas: texto (2/3) à esquerda + imagem (1/3) à direita */}
      <div className="relative z-10 w-full min-h-screen grid grid-cols-1 lg:grid-cols-3">
        {/* Coluna de texto (~2/3 da largura, alinhada à esquerda e centralizada na vertical) */}
        <div className="lg:col-span-2 flex flex-col justify-center px-6 sm:px-10 lg:pl-16 xl:pl-24 lg:pr-10 pt-28 pb-12 lg:py-20">
          <div className="max-w-[600px]">
            <p
              className="inline-flex items-center gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.18em] mb-6"
              style={{ color: 'var(--text-muted)' }}
            >
              <span
                aria-hidden="true"
                className="inline-block w-7 h-px"
                style={{ backgroundColor: 'var(--text-muted)', opacity: 0.55 }}
              />
              Cardápio público do dia
            </p>

            <h1
              className="text-4xl sm:text-5xl md:text-6xl xl:text-[4rem] font-semibold tracking-[-0.02em] leading-[1.05] mb-6"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--text)',
              }}
            >
              Refeições de hoje na cozinha
            </h1>

            <p
              className="text-base md:text-[1.0625rem] leading-[1.65] mb-9 max-w-[520px]"
              style={{ color: 'var(--text-muted)' }}
            >
              Acompanhe os turnos de refeições programados ao longo da semana e o controle integrado entre estoque, nutrição e saída de insumos.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to={user ? '/painel' : '/login'}
                className="hero-glass-btn-accent group h-[44px] px-6 rounded-[10px] text-sm font-medium no-underline inline-flex items-center justify-center gap-2.5"
              >
                <span>{user ? 'Ir para o Painel' : 'Área da Equipe'}</span>
                <ArrowRight
                  size={16}
                  aria-hidden="true"
                  className="transition-transform duration-150 ease-out group-hover:translate-x-[3px]"
                />
              </Link>
            </div>
          </div>
        </div>

        {/* Coluna da imagem (1/3 à direita no desktop; abaixo centralizada ~70% no mobile) */}
        <div className="lg:col-span-1 relative flex items-end justify-center lg:justify-end self-stretch pb-8 lg:pb-0">
          {!imgHidden && (
            <motion.img
              src={imgSrc}
              alt="Composição culinária de ingredientes frescos da cozinha institucional"
              onError={handleImageError}
              initial={{
                opacity: 0,
                x: shouldReduceMotion ? 0 : 24,
              }}
              animate={{
                opacity: 1,
                x: 0,
              }}
              transition={{
                duration: shouldReduceMotion ? 0.25 : 0.6,
                ease: 'easeOut',
              }}
              className="w-[70%] lg:w-full h-auto lg:h-full max-h-[60vh] lg:max-h-screen object-contain object-bottom lg:object-right-bottom border-0 shadow-none select-none pointer-events-none"
              style={{
                filter: 'drop-shadow(0 20px 36px rgba(0, 0, 0, 0.28))',
              }}
            />
          )}
        </div>
      </div>
    </section>
  )
}
