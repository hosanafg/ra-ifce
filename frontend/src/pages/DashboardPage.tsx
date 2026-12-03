import type React from 'react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Eye,
  MoreHorizontal,
  Package,
  Plus,
  UtensilsCrossed,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import AdminAvaliacoesStats from '../components/AdminAvaliacoesStats'
import AppLayout from '../components/AppLayout'
import { useAuth } from '../contexts/AuthContext'
import {
  listarCardapiosApi,
  listarInsumosApi,
  listarPratosApi,
  resumoEstoqueApi,
} from '../services/api'
import type { CardapioResponse, EstoqueResumo, InsumoResponse, PratoResponse } from '../types'

type MenuKey = 'estoque' | 'pratos' | 'cardapios'

interface StatMenuAction {
  label: string
  tooltip: string
  to: string
  icon: 'eye' | 'plus'
}

interface StatCardMenuProps {
  menuKey: MenuKey
  openMenu: MenuKey | null
  setOpenMenu: React.Dispatch<React.SetStateAction<MenuKey | null>>
  buttonLabel: string
  actions: StatMenuAction[]
  onNavigate: (to: string) => void
}

interface QuickActionCard {
  id: string
  to: string
  titulo: string
  descricao: string
  Icon: LucideIcon
}

const ACOES_RAPIDAS: QuickActionCard[] = [
  {
    id: 'nota-entrada',
    to: '/estoque?tab=entrada',
    titulo: 'Lançar Nota de Entrada',
    descricao: 'Registrar novos lotes de insumos com validade no estoque.',
    Icon: Package,
  },
  {
    id: 'notas-retirada',
    to: '/retiradas',
    titulo: 'Notas de Retirada',
    descricao: 'Gerar lista consolidada de ingredientes e dar baixa PEPS.',
    Icon: ClipboardList,
  },
]

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  )

  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)')
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    setIsDesktop(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return isDesktop
}

function StatCardMenu({
  menuKey,
  openMenu,
  setOpenMenu,
  buttonLabel,
  actions,
  onNavigate,
}: StatCardMenuProps) {
  const isOpen = openMenu === menuKey
  return (
    <div className="stat-menu-wrap" data-stat-menu>
      <button
        type="button"
        className="stat-ellipsis-btn has-semi-tooltip"
        aria-label={buttonLabel}
        aria-expanded={isOpen}
        data-tooltip={buttonLabel}
        onClick={() => setOpenMenu(prev => (prev === menuKey ? null : menuKey))}
      >
        <MoreHorizontal size={18} />
      </button>
      <div className={`stat-sliding-menu ${isOpen ? 'is-open' : ''}`}>
        {actions.map(action => (
          <button
            key={action.to}
            type="button"
            className="stat-menu-action has-semi-tooltip"
            data-tooltip={action.tooltip}
            onClick={() => {
              setOpenMenu(null)
              onNavigate(action.to)
            }}
          >
            {action.icon === 'eye' ? <Eye size={15} /> : <Plus size={15} />}
            {action.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion()
  const isDesktop = useIsDesktop()
  const isEstoquista = user?.papel === 'ESTOQUISTA' || user?.papel === 'ADMIN'

  const [resumo, setResumo] = useState<EstoqueResumo[]>([])
  const [pratos, setPratos] = useState<PratoResponse[]>([])
  const [cardapios, setCardapios] = useState<CardapioResponse[]>([])
  const [insumos, setInsumos] = useState<InsumoResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null)
  const [activeActionId, setActiveActionId] = useState<string | null>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as HTMLElement | null
      if (!target?.closest('[data-stat-menu]')) {
        setOpenMenu(null)
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenMenu(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  useEffect(() => {
    const tasks: Promise<void>[] = [
      resumoEstoqueApi().then(setResumo).catch(() => {}),
      listarPratosApi().then(setPratos).catch(() => {}),
      listarCardapiosApi().then(setCardapios).catch(() => {}),
    ]
    if (isEstoquista) {
      tasks.push(listarInsumosApi().then(setInsumos).catch(() => {}))
    }
    Promise.all(tasks).finally(() => setLoading(false))
  }, [isEstoquista])

  const hoje = new Date()
  const em7Dias = new Date()
  em7Dias.setDate(hoje.getDate() + 7)
  const hojeStr = hoje.toISOString().slice(0, 10)
  const em7DiasStr = em7Dias.toISOString().slice(0, 10)

  const vencidos = insumos.filter(i => i.validade < hojeStr && Number(i.quantidade) > 0)
  const vencendo = insumos.filter(
    i => i.validade >= hojeStr && i.validade <= em7DiasStr && Number(i.quantidade) > 0
  )
  const semEstoque = resumo.filter(r => Number(r.quantidadeDisponivel) <= 0)

  const layoutTransition = shouldReduceMotion
    ? { duration: 0 }
    : activeActionId !== null
      ? { type: 'spring' as const, stiffness: 220, damping: 28 }
      : { duration: 0.2, ease: 'easeOut' as const }

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <p
            className="inline-flex items-center gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.18em] mb-3"
            style={{ color: 'var(--ed-muted)' }}
          >
            <span
              aria-hidden="true"
              className="inline-block w-6 h-px"
              style={{ backgroundColor: 'var(--ed-muted)', opacity: 0.55 }}
            />
            RA - IFCE Maracanaú
          </p>
          <h1 className="page-title">Olá, {user?.nome}</h1>
          <p className="page-subtitle">
            Visão geral da cozinha — perfil <strong>{user?.papel}</strong>
          </p>
        </div>

        <div className="row-actions">
          <Link to="/" className="ed-action-btn group">
            <span>Ver Cardápio Público</span>
            <ArrowRight
              size={15}
              aria-hidden="true"
              className="transition-transform duration-150 ease-out group-hover:translate-x-[3px]"
            />
          </Link>
        </div>
      </div>

      {loading ? (
        <div
          className="rounded-[14px] p-10 text-center text-sm"
          style={{ backgroundColor: 'var(--ed-card)', color: 'var(--ed-muted)' }}
        >
          Carregando indicadores...
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card stat-card-accent">
              <div className="stat-card-header">
                <div className="stat-label">
                  <Package size={15} aria-hidden="true" /> Alimentos em Estoque
                </div>
                <StatCardMenu
                  menuKey="estoque"
                  openMenu={openMenu}
                  setOpenMenu={setOpenMenu}
                  buttonLabel="Opções de estoque"
                  onNavigate={navigate}
                  actions={[
                    {
                      label: 'Visualizar estoque',
                      tooltip: 'Ir para a visualização do estoque',
                      to: '/estoque',
                      icon: 'eye',
                    },
                    {
                      label: 'Cadastrar novo Alimento',
                      tooltip: 'Ir para o cadastro de alimentos',
                      to: '/estoque?tab=alimentos',
                      icon: 'plus',
                    },
                  ]}
                />
              </div>
              <div className="stat-value">{resumo.length}</div>
              <div className="stat-desc">{semEstoque.length} zerado(s)</div>
            </div>

            <div className="stat-card stat-card-accent">
              <div className="stat-card-header">
                <div className="stat-label">
                  <UtensilsCrossed size={15} aria-hidden="true" /> Pratos Cadastrados
                </div>
                <StatCardMenu
                  menuKey="pratos"
                  openMenu={openMenu}
                  setOpenMenu={setOpenMenu}
                  buttonLabel="Opções de pratos"
                  onNavigate={navigate}
                  actions={[
                    {
                      label: 'Visualizar pratos',
                      tooltip: 'Ir para a lista de pratos',
                      to: '/pratos',
                      icon: 'eye',
                    },
                    {
                      label: 'Cadastrar novo prato',
                      tooltip: 'Ir para o cadastro de prato',
                      to: '/pratos?novo=true',
                      icon: 'plus',
                    },
                  ]}
                />
              </div>
              <div className="stat-value">{pratos.length}</div>
              <div className="stat-desc">Com ficha técnica e receita</div>
            </div>

            <div className="stat-card stat-card-accent">
              <div className="stat-card-header">
                <div className="stat-label">
                  <CalendarDays size={15} aria-hidden="true" /> Cardápios Semanais
                </div>
                <StatCardMenu
                  menuKey="cardapios"
                  openMenu={openMenu}
                  setOpenMenu={setOpenMenu}
                  buttonLabel="Opções de cardápio"
                  onNavigate={navigate}
                  actions={[
                    {
                      label: 'Visualizar cardápio da semana',
                      tooltip: 'Ir para o cardápio público da semana',
                      to: '/',
                      icon: 'eye',
                    },
                    {
                      label: 'Cadastrar novo cardápio',
                      tooltip: 'Ir para o cadastro de cardápio semanal',
                      to: '/cardapios/novo',
                      icon: 'plus',
                    },
                  ]}
                />
              </div>
              <div className="stat-value">{cardapios.length}</div>
              <div className="stat-desc">Validados contra o estoque</div>
            </div>

            {isEstoquista && (
              <div className={`stat-card ${vencidos.length > 0 ? 'stat-card-danger' : 'stat-card-warning'}`}>
                <div className="stat-label">
                  <AlertTriangle size={15} aria-hidden="true" /> Atenção de Validade
                </div>
                <div className="stat-value">{vencidos.length + vencendo.length}</div>
                <div className="stat-desc">
                  {vencidos.length} vencido(s) · {vencendo.length} vencem em 7 dias
                </div>
              </div>
            )}
          </div>

          {isEstoquista && (
            <section aria-labelledby="acoes-rapidas-titulo" className="mb-10">
              <h2 id="acoes-rapidas-titulo" className="section-title">
                Ações Rápidas
              </h2>

              <LayoutGroup id="dashboard-acoes-rapidas">
                <div className="flex flex-col md:flex-row gap-3 w-full">
                  {ACOES_RAPIDAS.map(action => {
                    const isActive = activeActionId === action.id
                    const Icon = action.Icon

                    return (
                      <motion.div
                        key={action.id}
                        layout={!shouldReduceMotion}
                        transition={{ layout: layoutTransition }}
                        style={{
                          flexGrow: !isDesktop ? 0 : shouldReduceMotion ? 1 : isActive ? 1.35 : 1,
                          flexShrink: 1,
                          flexBasis: isDesktop ? 0 : 'auto',
                        }}
                        onPointerEnter={e => {
                          if (e.pointerType === 'mouse') setActiveActionId(action.id)
                        }}
                        onPointerLeave={e => {
                          if (e.pointerType === 'mouse') {
                            setActiveActionId(prev => (prev === action.id ? null : prev))
                          }
                        }}
                      >
                        <Link
                          to={action.to}
                          onFocus={() => setActiveActionId(action.id)}
                          onBlur={() =>
                            setActiveActionId(prev => (prev === action.id ? null : prev))
                          }
                          className="group flex flex-col justify-between h-full min-h-[144px] p-6 rounded-[14px] border-0 shadow-none no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032]"
                          style={{
                            backgroundColor: isActive
                              ? 'var(--ed-card-hover)'
                              : 'var(--ed-card)',
                            color: 'var(--ed-ink)',
                            transition: 'background-color 180ms ease-out',
                          }}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <span
                                className="w-10 h-10 rounded-[10px] inline-flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: 'var(--ed-chip-bg)',
                                  color: 'var(--ed-ink)',
                                }}
                              >
                                <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
                              </span>
                              <h3
                                className="text-lg sm:text-xl font-semibold tracking-[-0.02em] leading-snug"
                                style={{
                                  fontFamily: 'var(--font-display)',
                                  color: 'var(--ed-ink)',
                                }}
                              >
                                {action.titulo}
                              </h3>
                            </div>

                            <ArrowRight
                              size={18}
                              aria-hidden="true"
                              className="shrink-0 mt-1 transition-transform duration-200 ease-out group-hover:translate-x-1"
                              style={{
                                color: 'var(--ed-muted)',
                                opacity: isActive ? 1 : 0.65,
                              }}
                            />
                          </div>

                          <p
                            className="mt-4 text-sm leading-[1.55]"
                            style={{ color: 'var(--ed-muted)' }}
                          >
                            {action.descricao}
                          </p>
                        </Link>
                      </motion.div>
                    )
                  })}
                </div>
              </LayoutGroup>
            </section>
          )}

          {isEstoquista && (vencidos.length > 0 || vencendo.length > 0) && (
            <section aria-labelledby="lotes-validade-titulo" className="mb-10">
              <h2 id="lotes-validade-titulo" className="section-title">
                Lotes Vencidos ou Próximos do Vencimento
              </h2>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Alimento</th>
                      <th>Lote</th>
                      <th>Quantidade</th>
                      <th>Validade</th>
                      <th>Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...vencidos, ...vencendo].map(lote => {
                      const isVencido = lote.validade < hojeStr
                      return (
                        <tr key={lote.id}>
                          <td>
                            <strong>{lote.alimento}</strong>
                          </td>
                          <td>{lote.lote}</td>
                          <td>
                            {lote.quantidade} {lote.unidade}
                          </td>
                          <td>{lote.validade}</td>
                          <td>
                            <span className={`badge ${isVencido ? 'badge-error' : 'badge-warning'}`}>
                              {isVencido ? 'Vencido' : 'Vence em breve'}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {user?.papel === 'ADMIN' && <AdminAvaliacoesStats />}
        </>
      )}
    </AppLayout>
  )
}
