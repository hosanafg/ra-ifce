import React, { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, KeyRound, Moon, Sun } from 'lucide-react'
import AuthCarouselPane from '../components/AuthCarouselPane'
import SiteFooter from '../components/SiteFooter'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { loginApi } from '../services/api'
import { formatCpf } from '../utils/cpf'
import './LoginPage.css'

export default function LoginPage() {
  const { user, setSession } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [login, setLogin] = useState('')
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
      const res = await loginApi({ login: login.trim(), senha })
      setSession(res)
      if (res.usuario.precisaRedefinirSenha) {
        navigate('/redefinir-senha-admin', { replace: true })
      } else {
        navigate('/painel')
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Usuário ou senha inválidos')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-editorial min-h-screen flex flex-col">
      {/* Grid dividido ao meio (50% formulário / 50% carrossel) */}
      <main className="relative flex-1 grid grid-cols-1 lg:grid-cols-2">
        {/* Botão discreto de alternância de tema (sem cabeçalho nem ícone de marca) */}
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

        {/* Metade esquerda: Formulário de login */}
        <section
          aria-labelledby="login-heading"
          className="flex flex-col items-center justify-center px-6 sm:px-10 lg:px-16 py-20 lg:py-16"
        >
          <div className="w-full max-w-[380px]">
            <header className="mb-10">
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
                id="login-heading"
                className="text-3xl sm:text-4xl font-semibold tracking-[-0.02em] leading-[1.08] mb-2.5"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--text)' }}
              >
                Entrar no Sistema
              </h1>
              <p
                className="text-sm sm:text-[0.95rem] leading-[1.6]"
                style={{ color: 'var(--text-muted)' }}
              >
                Acesse o painel da cozinha com suas credenciais.
              </p>
            </header>

            {erro && (
              <div className="alert alert-error mb-6" role="alert">
                <AlertCircle size={17} className="alert-icon" />
                <span>{erro}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <div>
                <label className="sr-only" htmlFor="login">
                  CPF ou Usuário Admin
                </label>
                <input
                  id="login"
                  type="text"
                  className="login-underline-input"
                  value={login}
                  onChange={e => {
                    const val = e.target.value
                    setLogin(/[a-zA-Z]/.test(val) ? val : formatCpf(val))
                  }}
                  placeholder="CPF (000.000.000-00) ou admin"
                  required
                  autoComplete="username"
                />
              </div>

              <div className="relative">
                <label className="sr-only" htmlFor="senha">
                  Senha
                </label>
                <input
                  id="senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  className="login-underline-input pr-10"
                  value={senha}
                  onChange={e => setSenha(e.target.value)}
                  placeholder="Senha"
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
                {loading ? <span className="spinner" /> : 'Entrar'}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t" style={{ borderColor: 'var(--border, rgba(128,128,128,0.2))' }}>
              <Link
                to="/primeiro-acesso-admin"
                className="btn btn-outline w-full inline-flex items-center justify-center gap-2"
              >
                <KeyRound size={16} aria-hidden="true" />
                <span>Primeiro acesso Admin</span>
              </Link>
              <p className="mt-3 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                Novas contas de Estoquista e Nutricionista são cadastradas apenas pelo Administrador.
              </p>
            </div>
          </div>
        </section>

        {/* Metade direita: Espaço para imagem + Carrossel editorial */}
        <AuthCarouselPane />
      </main>

      <SiteFooter />
    </div>
  )
}
