import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Moon, Sun } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'

export default function HeroSection() {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const shouldReduceMotion = useReducedMotion()

  return (
    <section
      aria-label="Apresentação Cozinha e Estoque"
      className="hero-section relative min-h-screen w-full overflow-x-clip border-0 shadow-none"
    >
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
          className="hero-glass-btn w-[44px] h-[44px] rounded-[10px] inline-flex items-center justify-center cursor-pointer"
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
            className="hero-glass-btn-accent group h-[44px] px-5 rounded-[10px] text-sm font-bold no-underline inline-flex items-center justify-center gap-2"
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
              className="hero-glass-btn h-[44px] px-4 sm:px-5 rounded-[10px] text-sm font-bold no-underline inline-flex items-center justify-center"
            >
              Entrar
            </Link>
            <Link
              to="/registrar"
              className="hero-glass-btn-accent group h-[44px] px-4 sm:px-5 rounded-[10px] text-sm font-bold no-underline inline-flex items-center justify-center gap-2"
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

      {/* Bloco de texto à esquerda: padding-top = var(--hero-top) alinhado ao topo da imagem */}
      <div
        className="relative z-10 w-full lg:w-1/2 lg:min-h-screen flex flex-col px-6 sm:px-10 lg:pl-16 xl:pl-24 lg:pr-8 pb-12 lg:pb-30"
        style={{ paddingTop: 'var(--hero-top)' }}
      >
        <div className="flex flex-col gap-10 lg:flex-1 lg:justify-between">
          {/* Topo: alinhado ao topo da imagem */}
          <p
            className="inline-flex items-center gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.18em]"
            style={{ color: 'var(--text-muted)' }}
          >
            <span
              aria-hidden="true"
              className="inline-block w-7 h-px"
              style={{ backgroundColor: 'var(--text-muted)', opacity: 0.55 }}
            />
            RA - IFCE Maracanaú
          </p>

          {/* Meio: título (até o meio da página) + descrição */}
          <div>
            <h1
              className="text-4xl sm:text-5xl md:text-6xl xl:text-[4.5rem] font-semibold tracking-[-0.02em] leading-[1.05] mb-6"
              style={{ fontFamily: 'var(--font-display)', color: 'var(--text)' }}
            >
              Refeições de hoje na cozinha
            </h1>

            <p
              className="text-base md:text-[1.0625rem] leading-[1.65] max-w-[500px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <span className="block">Confira o cardápio da semana</span>
              <span className="block">Avalie os pratos</span>
              <span className="block">Registre o estoque, cadastre as refeições e faça a emissão de notas</span>
            </p>
          </div>

          {/* Base: alinhado à base da imagem */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={user ? '/painel' : '/login'}
              className="hero-glass-btn-accent group h-[44px] px-6 rounded-[10px] text-sm font-bold no-underline inline-flex items-center justify-center gap-2.5"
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

      {/* Imagem no desktop: top = var(--hero-top), right = 0, bottom = 0, width = 46vw */}
      <motion.div
        initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: shouldReduceMotion ? 0.25 : 0.6, ease: 'easeOut' }}
        className="hero-art-mask hidden lg:block absolute right-0 bottom-30 w-[50vw] z-10 pointer-events-none"
        style={{ top: 'var(--hero-top)' }}
      >
        <img
          src="/images/landingpage.png"
          alt="Ilustração editorial de ingredientes, tigelas e utensílios da cozinha"
          className="hero-art-img w-full h-full object-contain object-right-bottom border-0 shadow-none select-none"
        />
      </motion.div>

      {/* Imagem no mobile: abaixo do texto, 80% da largura, centralizada */}
      <motion.div
        initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: shouldReduceMotion ? 0.25 : 0.6, ease: 'easeOut' }}
        className="hero-art-mask lg:hidden relative z-10 w-[80%] mx-auto pb-28 flex justify-center pointer-events-none"
      >
        <img
          src="/images/landingpage.png"
          alt="Ilustração editorial de ingredientes, tigelas e utensílios da cozinha"
          className="hero-art-mask hidden lg:block absolute right-0 bottom-30 w-[50vw] z-10 pointer-events-none"
        />
      </motion.div>
    </section>
  )
}
