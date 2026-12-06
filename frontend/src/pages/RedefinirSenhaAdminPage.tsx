import React, { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, Moon, ShieldCheck, Sun } from 'lucide-react'
import AuthCarouselPane from '../components/AuthCarouselPane'
import SiteFooter from '../components/SiteFooter'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { redefinirSenhaInicialApi } from '../services/api'
import './LoginPage.css'

export default function RedefinirSenhaAdminPage() {
  const { user, setSession } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [mostrarNova, setMostrarNova] = useState(false)
  const [mostrarConfirmar, setMostrarConfirmar] = useState(false)
  const [erro, setErro] = useState('')
  const [loading, setLoading] = useState(false)

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!user.precisaRedefinirSenha) {
    return <Navigate to="/painel" replace />
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErro('')

    if (novaSenha.length < 6) {
      setErro('A nova senha deve ter no mínimo 6 caracteres.')
      return
    }
    if (novaSenha !== confirmarSenha) {
      setErro('A nova senha e a confirmação não coincidem.')
      return
    }

    setLoading(true)
    try {
      const res = await redefinirSenhaInicialApi({ novaSenha, confirmarSenha })
      setSession(res)
      navigate('/painel', { replace: true })
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao redefinir a senha')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-editorial min-h-screen flex flex-col">
      <main className="relative flex-1 grid grid-cols-1 lg:grid-cols-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
          data-tooltip={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
          className="login-theme-btn has-semi-tooltip has-semi-tooltip-left has-semi-tooltip-bottom absolute top-6 left-6 z-20 w-[40px] h-[40px] rounded-[10px] inline-flex items-center justify-center cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun size={17} aria-hidden="true" />
          ) : (
            <Moon size={17} aria-hidden="true" />
          )}
        </button>

        <section
          aria-labelledby="reset-admin-heading"
          className="flex flex-col items-center justify-center px-6 sm:px-10 lg:px-16 py-20 lg:py-16"
        >
          <div className="w-full max-w-[400px]">
            <header className="mb-8">
              <p
                className="inline-flex items-center gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.18em] mb-4"
                style={{ color: 'var(--text-muted)' }}
              >
                <span
                  aria-hidden="true"
                  className="inline-block w-6 h-px"
                  style={{ backgroundColor: 'var(--text-muted)', opacity: 0.55 }}
                />
                RA - IFCE Maracanaú
              </p>

              <h1
                id="reset-admin-heading"
                className="text-3xl sm:text-4xl font-semibold tracking-[-0.02em] leading-[1.08] mb-2.5"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--text)' }}
              >
                Redefinir Senha
              </h1>
              <p
                className="text-sm sm:text-[0.95rem] leading-[1.6]"
                style={{ color: 'var(--text-muted)' }}
              >
                Por segurança, defina uma nova senha para sua conta antes de acessar o sistema.
              </p>
            </header>

            <div className="alert alert-warning mb-6" role="note">
              <ShieldCheck size={18} className="alert-icon" />
              <span>
                Etapa obrigatória de primeiro acesso. Após salvar, a senha padrão deixará de funcionar permanentemente.
              </span>
            </div>

            {erro && (
              <div className="alert alert-error mb-6" role="alert">
                <AlertCircle size={17} className="alert-icon" />
                <span>{erro}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <div className="relative">
                <label className="sr-only" htmlFor="nova-senha">
                  Definir nova senha
                </label>
                <input
                  id="nova-senha"
                  type={mostrarNova ? 'text' : 'password'}
                  className="login-underline-input pr-10"
                  value={novaSenha}
                  onChange={e => setNovaSenha(e.target.value)}
                  placeholder="Definir nova senha (mínimo 6 caracteres)"
                  required
                  minLength={6}
                  maxLength={100}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="login-eye-btn"
                  onClick={() => setMostrarNova(s => !s)}
                  aria-label="Mostrar ou ocultar nova senha"
                >
                  {mostrarNova ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              <div className="relative">
                <label className="sr-only" htmlFor="confirmar-nova-senha">
                  Confirmar nova senha
                </label>
                <input
                  id="confirmar-nova-senha"
                  type={mostrarConfirmar ? 'text' : 'password'}
                  className="login-underline-input pr-10"
                  value={confirmarSenha}
                  onChange={e => setConfirmarSenha(e.target.value)}
                  placeholder="Confirmar nova senha"
                  required
                  minLength={6}
                  maxLength={100}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="login-eye-btn"
                  onClick={() => setMostrarConfirmar(s => !s)}
                  aria-label="Mostrar ou ocultar confirmação da senha"
                >
                  {mostrarConfirmar ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              <button type="submit" className="login-submit-btn mt-2" disabled={loading}>
                {loading ? <span className="spinner" /> : 'Salvar Nova Senha e Acessar'}
              </button>
            </form>
          </div>
        </section>

        <AuthCarouselPane />
      </main>

      <SiteFooter />
    </div>
  )
}

