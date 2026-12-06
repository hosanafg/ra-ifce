import React, { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  ChefHat,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  ShieldAlert,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import ThemeToggle from './ThemeToggle'
import SiteFooter from './SiteFooter'
import './AppLayout.css'

interface AppLayoutProps {
  children: React.ReactNode
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { user, logout, isImpersonating, restoreAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [notasAberto, setNotasAberto] = useState(false)
  const notasRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!notasAberto) return
    function handleMouseDown(e: MouseEvent) {
      if (notasRef.current && !notasRef.current.contains(e.target as Node)) {
        setNotasAberto(false)
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setNotasAberto(false)
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [notasAberto])

  if (!user) return null

  const isAdmin = user.papel === 'ADMIN'
  const isEstoquista = user.papel === 'ESTOQUISTA' || isAdmin
  const isNutricionista = user.papel === 'NUTRICIONISTA' || isAdmin

  const rotaNotasEntrada = isEstoquista ? '/estoque?tab=entrada' : '/estoque?tab=resumo'
  const rotaNotasRetirada = isNutricionista ? '/retiradas' : '/retiradas?modo=resumo'
  const notasAtivo =
    location.pathname.startsWith('/retiradas') ||
    (location.pathname === '/estoque' && location.search.includes('tab=entrada'))

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <nav className="app-nav">
        <div className="app-nav-left">
          <NavLink to="/painel" className="app-nav-brand">
            <span className="app-nav-brand-icon">
              <ChefHat size={19} />
            </span>
            <span>Cozinha &amp; Estoque</span>
          </NavLink>

          <div className="app-nav-links">
            <NavLink to="/painel" end className={({ isActive }) => `app-nav-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={16} />
              Visão Geral
            </NavLink>
            <div className="app-nav-dropdown">
              <NavLink to="/estoque" className={({ isActive }) => `app-nav-link ${isActive ? 'active' : ''}`}>
                <Package size={16} />
                Estoque
              </NavLink>
              <div className="app-nav-submenu" role="menu" aria-label="Atalhos de Estoque">
                {isEstoquista ? (
                  <>
                    <NavLink
                      to="/estoque?tab=insumos"
                      className="app-nav-subitem"
                      role="menuitem"
                      onClick={e => e.currentTarget.blur()}
                    >
                      Lotes em Estoque
                    </NavLink>
                    <NavLink
                      to="/estoque?tab=alimentos"
                      className="app-nav-subitem"
                      role="menuitem"
                      onClick={e => e.currentTarget.blur()}
                    >
                      Alimentos
                    </NavLink>
                    <NavLink
                      to="/estoque?tab=entrada"
                      className="app-nav-subitem"
                      role="menuitem"
                      onClick={e => e.currentTarget.blur()}
                    >
                      Notas de Entrada
                    </NavLink>
                  </>
                ) : (
                  <>
                    <NavLink
                      to="/estoque?tab=resumo"
                      className="app-nav-subitem"
                      role="menuitem"
                      onClick={e => e.currentTarget.blur()}
                    >
                      Resumo
                    </NavLink>
                    <NavLink
                      to="/estoque?tab=alimentos"
                      className="app-nav-subitem"
                      role="menuitem"
                      onClick={e => e.currentTarget.blur()}
                    >
                      Alimentos
                    </NavLink>
                  </>
                )}
              </div>
            </div>
            <NavLink to="/pratos" className={({ isActive }) => `app-nav-link ${isActive ? 'active' : ''}`}>
              <UtensilsCrossed size={16} />
              Pratos
            </NavLink>
            <NavLink to="/cardapios" className={({ isActive }) => `app-nav-link ${isActive ? 'active' : ''}`}>
              <CalendarDays size={16} />
              Cardápios
            </NavLink>
            <div ref={notasRef} className={`app-nav-dropdown ${notasAberto ? 'is-open' : ''}`}>
              <button
                type="button"
                className={`app-nav-link app-nav-link-btn ${notasAtivo ? 'active' : ''}`}
                aria-haspopup="menu"
                aria-expanded={notasAberto}
                onClick={() => setNotasAberto(prev => !prev)}
              >
                <ClipboardList size={16} />
                Notas
              </button>
              <div className="app-nav-submenu" role="menu" aria-label="Menu de Notas">
                <NavLink
                  to={rotaNotasEntrada}
                  className="app-nav-subitem has-semi-tooltip has-semi-tooltip-left"
                  role="menuitem"
                  data-tooltip={
                    isEstoquista
                      ? 'Ir para Notas de Entrada'
                      : 'Visualização do resumo do estoque'
                  }
                  onClick={e => {
                    e.currentTarget.blur()
                    setNotasAberto(false)
                  }}
                >
                  Notas de Entrada
                </NavLink>
                <NavLink
                  to={rotaNotasRetirada}
                  className="app-nav-subitem has-semi-tooltip has-semi-tooltip-left"
                  role="menuitem"
                  data-tooltip={
                    isNutricionista
                      ? 'Ir para Notas de Retirada'
                      : 'Visualização do resumo de notas de retirada'
                  }
                  onClick={e => {
                    e.currentTarget.blur()
                    setNotasAberto(false)
                  }}
                >
                  Notas de Retirada
                </NavLink>
              </div>
            </div>
            <NavLink to="/admin/usuarios" className={({ isActive }) => `app-nav-link ${isActive ? 'active' : ''}`}>
              <Users size={16} />
              Usuários
            </NavLink>
          </div>
        </div>

        <div className="app-nav-right">
          <div className="app-user-pill">
            <span>{user.nome}</span>
            <span className="app-user-role">{user.papel}</span>
          </div>
          <ThemeToggle />
          <button type="button" onClick={handleLogout} className="app-nav-logout">
            <LogOut size={15} />
            Sair
          </button>
        </div>
      </nav>

      {isImpersonating && (
        <div className="app-impersonate-bar">
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldAlert size={16} />
            Modo Suporte ativo: você está acessando como <strong>{user.nome}</strong> ({user.papel}).
          </span>
          <button type="button" onClick={restoreAdmin} className="btn btn-outline btn-sm">
            Voltar para conta Admin
          </button>
        </div>
      )}

      <main className="app-main">{children}</main>
      <SiteFooter />
    </div>
  )
}
