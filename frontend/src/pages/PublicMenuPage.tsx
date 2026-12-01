import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChefHat,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import FluxoCozinhaSection from '../components/FluxoCozinhaSection'
import ThemeToggle from '../components/ThemeToggle'
import { avaliarPratoApi, cardapioHojeApi } from '../services/api'
import type { ItemCardapioResponse } from '../types'
import './PublicMenuPage.css'

export default function PublicMenuPage() {
  const { user } = useAuth()
  const [itens, setItens] = useState<ItemCardapioResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')

  const [avaliando, setAvaliando] = useState<ItemCardapioResponse | null>(null)
  const [nomeAvaliador, setNomeAvaliador] = useState('')
  const [nota, setNota] = useState(5)
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [erroModal, setErroModal] = useState('')

  useEffect(() => {
    cardapioHojeApi()
      .then(setItens)
      .catch(e => setErro(e instanceof Error ? e.message : 'Erro ao carregar cardápio de hoje'))
      .finally(() => setLoading(false))
  }, [])

  async function handleAvaliar(e: React.FormEvent) {
    e.preventDefault()
    if (!avaliando) return
    setEnviando(true)
    setErroModal('')
    try {
      const res = await avaliarPratoApi({
        itemCardapioId: avaliando.id,
        nomeAvaliador: nomeAvaliador.trim(),
        nota,
      })
      setAviso(res.mensagem || 'Avaliação registrada. Obrigado!')
      setAvaliando(null)
      setNomeAvaliador('')
      setNota(5)
      setTimeout(() => setAviso(''), 4000)
    } catch (err) {
      setErroModal(err instanceof Error ? err.message : 'Não foi possível enviar a avaliação')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }}>
      <header className="navbar">
        <Link to="/" className="navbar-logo">
          <span className="navbar-logo-icon">
            <ChefHat size={19} />
          </span>
          <span>Cozinha &amp; Estoque</span>
        </Link>

        <div className="navbar-actions">
          <ThemeToggle />
          {user ? (
            <Link to="/painel" className="btn btn-primary btn-sm">
              Acessar Painel
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm" style={{ color: '#f7f7f4', borderColor: 'rgba(255,255,255,0.4)' }}>
                Entrar
              </Link>
              <Link to="/registrar" className="btn btn-primary btn-sm">
                Criar Conta
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="home-hero">
        <div className="home-hero-eyebrow">
          <span className="badge">
            <CalendarDays size={13} /> Cardápio Público do Dia
          </span>
        </div>
        <h1 className="home-hero-title">
          Refeições de <span>Hoje</span> na Cozinha
        </h1>
        <p className="home-hero-subtitle">
          Confira os pratos programados para hoje e deixe sua avaliação de 1 a 5 estrelas para ajudar nossa equipe de nutrição.
        </p>
        <div className="home-hero-actions">
          <Link to={user ? '/painel' : '/login'} className="btn btn-primary btn-lg">
            {user ? 'Ir para o Painel' : 'Área da Equipe'}
          </Link>
        </div>
      </section>

      <section id="cardapio-hoje" className="home-section">
        <h2 className="home-section-title">Cardápio de Hoje</h2>
        <p className="home-section-sub">
          {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
        </p>

        {erro && (
          <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>
            <AlertCircle size={18} className="alert-icon" />
            <span>{erro}</span>
          </div>
        )}

        {loading ? (
          <div className="card empty-state">Carregando cardápio de hoje...</div>
        ) : itens.length === 0 ? (
          <div className="card empty-state">
            Nenhum prato cadastrado no cardápio para hoje.
          </div>
        ) : (
          <div className="home-grid">
            {itens.map(item => (
              <div key={item.id} className="feature-card">
                <div>
                  <div className="feature-icon">
                    <UtensilsCrossed size={22} />
                  </div>
                  <h3 className="feature-title">{item.prato}</h3>
                  {item.categoria && (
                    <div style={{ marginBottom: '0.45rem' }}>
                      <span className="badge">{item.categoria}</span>
                    </div>
                  )}
                  <p className="feature-desc">
                    Produção prevista: <strong>{item.pesoKg} kg</strong>
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-outline btn-sm btn-full"
                  onClick={() => {
                    setAvaliando(item)
                    setErroModal('')
                  }}
                >
                  <Star size={15} /> Avaliar este prato
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <FluxoCozinhaSection
        footer={
          <footer className="home-footer home-footer-overlay">
            <span className="home-footer-spacer" aria-hidden="true" />
            <span className="home-footer-copy">
              Cozinha &amp; Estoque — Gestão de Insumos, Pratos e Cardápios
            </span>
            <div className="home-footer-social">
              <span>Encontre-nos:</span>
              <a
                href="https://github.com/hosanafg/ra-ifce"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Repositório no GitHub"
                title="https://github.com/hosanafg/ra-ifce"
                className="home-footer-github"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
              </a>
            </div>
          </footer>
        }
      />

      {avaliando && (
        <div className="modal-backdrop" onClick={() => setAvaliando(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Avaliar: {avaliando.prato}</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAvaliando(null)}>
                <X size={18} />
              </button>
            </div>

            {erroModal && (
              <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                <AlertCircle size={17} className="alert-icon" />
                <span>{erroModal}</span>
              </div>
            )}

            <form onSubmit={handleAvaliar} className="form-stack">
              <div className="field">
                <label className="field-label" htmlFor="nomeAvaliador">Seu nome</label>
                <input
                  id="nomeAvaliador"
                  className="field-input"
                  value={nomeAvaliador}
                  onChange={e => setNomeAvaliador(e.target.value)}
                  placeholder="Ex.: Maria Silva"
                  required
                  maxLength={100}
                />
              </div>

              <div className="field">
                <span className="field-label">Nota (1 a 5 estrelas)</span>
                <div className="star-row">
                  {[1, 2, 3, 4, 5].map(n => (
                    <button
                      key={n}
                      type="button"
                      className={`star-btn ${nota === n ? 'selected' : ''}`}
                      onClick={() => setNota(n)}
                    >
                      <Star size={16} fill={n <= nota ? 'currentColor' : 'none'} />
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="row-actions" style={{ justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setAvaliando(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={enviando}>
                  {enviando ? <span className="spinner" /> : 'Enviar Avaliação'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {aviso && (
        <div className="toast">
          <CheckCircle2 size={18} />
          <span>{aviso}</span>
        </div>
      )}
    </div>
  )
}
