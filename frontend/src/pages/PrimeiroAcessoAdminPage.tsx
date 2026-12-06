import React, { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, Info, Moon, Sun } from 'lucide-react'
import AuthCarouselPane from '../components/AuthCarouselPane'
import SiteFooter from '../components/SiteFooter'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { loginApi } from '../services/api'
import './LoginPage.css'

export default function PrimeiroAcessoAdminPage() {
  const { user, setSession } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [login] = useState('admin')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [loading, setLoading] = useState(false)

  if (user?.precisaRedefinirSenha) {
    return <Navigate to="/redefinir-senha-admin" replace />
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setLoading(true)
    try {
      const res = await loginApi({ login, senha })
      setSession(res)
      if (res.usuario.precisaRedefinirSenha) {
        navigate('/redefinir-senha-admin', { replace: true })
      } else {
        navigate('/painel', { replace: true })
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Senha padrão inválida ou já alterada.')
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
          aria-labelledby="first-access-heading"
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
                id="first-access-heading"
                className="text-3xl sm:text-4xl font-semibold tracking-[-0.02em] leading-[1.08] mb-2.5"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--text)' }}
              >
                Primeiro Acesso Admin
              </h1>
              <p
                className="text-sm sm:text-[0.95rem] leading-[1.6]"
                style={{ color: 'var(--text-muted)' }}
              >
                Entre com o administrador padrão do sistema para configurar sua senha definitiva.
              </p>
            </header>

            <div className="alert alert-warning mb-6" role="note">
              <Info size={18} className="alert-icon" />
              <div>
                <strong>Atenção — Credenciais padrão:</strong>
                <div className="mt-1">
                  Usuário: <code>admin</code> · Senha padrão: <code>ifce@2026</code>
                </div>
                <div className="mt-1 text-xs opacity-90">
                  Esta é a senha padrão de fábrica. Ao entrar, você será direcionado obrigatoriamente para definir uma nova senha, e a senha padrão deixará de funcionar.
                </div>
              </div>
            </div>

            {erro && (
              <div className="alert alert-error mb-6" role="alert">
                <AlertCircle size={17} className="alert-icon" />
                <span>{erro}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <div>
                <label
                  htmlFor="admin-login"
                  className="block text-[0.72rem] font-semibold uppercase tracking-[0.12em] mb-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Usuário Administrador
                </label>
                <input
                  id="admin-login"
                  type="text"
                  className="login-underline-input"
                  value={login}
                  readOnly
                />
              </div>

              <div className="relative">
                <label className="sr-only" htmlFor="admin-senha-padrao">
                  Senha padrão
                </label>
                <input
                  id="admin-senha-padrao"
                  type={mostrarSenha ? 'text' : 'password'}
                  className="login-underline-input pr-10"
                  value={senha}
                  onChange={e => setSenha(e.target.value)}
                  placeholder="Digite a senha padrão (ifce@2026)"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="login-eye-btn"
                  onClick={() => setMostrarSenha(s => !s)}
                  aria-label="Mostrar ou ocultar senha"
                >
                  {mostrarSenha ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              <button type="submit" className="login-submit-btn mt-2" disabled={loading}>
                {loading ? <span className="spinner" /> : 'Entrar como Admin'}
              </button>
            </form>

            <p className="mt-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Já redefiniu a senha?{' '}
              <Link to="/login" className="login-link">
                Voltar para o login
              </Link>
            </p>
          </div>
        </section>

        <AuthCarouselPane />
      </main>

      <SiteFooter />
    </div>
  )
}

