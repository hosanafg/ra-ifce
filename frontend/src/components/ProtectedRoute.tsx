import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import type { Papel } from '../types'

interface ProtectedRouteProps {
  children: React.ReactNode
  roles?: Papel[]
}

export default function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
        Carregando sessão...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.precisaRedefinirSenha && location.pathname !== '/redefinir-senha-admin') {
    return <Navigate to="/redefinir-senha-admin" replace />
  }

  if (roles && !roles.includes(user.papel)) {
    return <Navigate to="/painel" replace />
  }

  return <>{children}</>
}
