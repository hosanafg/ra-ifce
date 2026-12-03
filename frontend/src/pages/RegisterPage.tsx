import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Eye, EyeOff, Moon, Sun } from 'lucide-react'
import AuthCarouselPane from '../components/AuthCarouselPane'
import SiteFooter from '../components/SiteFooter'
import { useTheme } from '../contexts/ThemeContext'
import { registrarApi } from '../services/api'
import type { Papel } from '../types'
import './LoginPage.css'

export default function RegisterPage() {
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const [nome, setNome] = useState('')
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [papel, setPapel] = useState<Papel>('ESTOQUISTA')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setSucesso('')
    setLoading(true)
    try {
      await registrarApi({
        nome: nome.trim(),
        login: login.trim(),
        senha,
        papel,
      })
      setSucesso('Conta criada com sucesso! Redirecionando para o login...')
      setTimeout(() => navigate('/login'), 1400)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao criar conta')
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
          title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
          className="login-theme-btn absolute top-6 left-6 z-20 w-[40px] h-[40px] rounded-[10px] inline-flex items-center justify-center cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun size={17} aria-hidden="true" />
          ) : (
            <Moon size={17} aria-hidden="true" />
          )}
        </button>

        {/* Metade esquerda: Formulário de cadastro */}
        <section
          aria-labelledby="register-heading"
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
                id="register-heading"
                className="text-3xl sm:text-4xl font-semibold tracking-[-0.02em] leading-[1.08] mb-2.5"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--text)' }}
              >
                Criar Conta
              </h1>
              <p
                className="text-sm sm:text-[0.95rem] leading-[1.6]"
                style={{ color: 'var(--text-muted)' }}
              >
                Cadastro de Servidores (Nutricionista e/ou Estoquista)
              </p>
            </header>

            {erro && (
              <div className="alert alert-error mb-6" role="alert">
                <AlertCircle size={17} className="alert-icon" />
                <span>{erro}</span>
              </div>
            )}

            {sucesso && (
              <div className="alert alert-success mb-6" role="status">
                <CheckCircle2 size={17} className="alert-icon" />
                <span>{sucesso}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              <div>
                <label className="sr-only" htmlFor="nome">
                  Nome completo
                </label>
                <input
                  id="nome"
                  type="text"
                  className="login-underline-input"
                  value={nome}
                  onChange={e => setNome(e.target.value)}
                  placeholder="Nome completo"
                  required
                  maxLength={100}
                  autoComplete="name"
                />
              </div>

              <div>
                <label className="sr-only" htmlFor="reg-login">
                  Email ou Nome de Usuário
                </label>
                <input
                  id="reg-login"
                  type="text"
                  className="login-underline-input"
                  value={login}
                  onChange={e => setLogin(e.target.value)}
                  placeholder="Email ou Nome de Usuário"
                  required
                  minLength={3}
                  maxLength={50}
                  autoComplete="username"
                />
              </div>

              <div className="relative">
                <label className="sr-only" htmlFor="reg-senha">
                  Senha
                </label>
                <input
                  id="reg-senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  className="login-underline-input pr-10"
                  value={senha}
                  onChange={e => setSenha(e.target.value)}
                  placeholder="Senha (mínimo 6 caracteres)"
                  required
                  minLength={6}
                  maxLength={100}
                  autoComplete="new-password"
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

              <div>
                <label
                  htmlFor="papel"
                  className="block text-[0.72rem] font-semibold uppercase tracking-[0.12em] mb-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Perfil
                </label>
                <select
                  id="papel"
                  className="login-underline-input cursor-pointer"
                  value={papel}
                  onChange={e => setPapel(e.target.value as Papel)}
                >
                  <option value="ESTOQUISTA">Estoquista</option>
                  <option value="NUTRICIONISTA">Nutricionista</option>
                </select>
              </div>

              <button type="submit" className="login-submit-btn mt-2" disabled={loading}>
                {loading ? <span className="spinner" /> : 'Cadastrar'}
              </button>
            </form>

            <p className="mt-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Já tem conta?{' '}
              <Link to="/login" className="login-link">
                Entrar
              </Link>
            </p>
          </div>
        </section>

        {/* Metade direita: Espaço para imagem + Carrossel editorial */}
        <AuthCarouselPane />
      </main>

      <SiteFooter />
    </div>
  )
}
