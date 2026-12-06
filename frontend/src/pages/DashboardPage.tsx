import type React from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Eye,
  FileInput,
  FileOutput,
  MoreHorizontal,
  Package,
  Plus,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import AdminAvaliacoesStats from '../components/AdminAvaliacoesStats'
import AppLayout from '../components/AppLayout'
import CalendarioSemanal from '../components/CalendarioSemanal'
import type { RefeicoesDia } from '../components/CalendarioSemanal'
import { useAuth } from '../contexts/AuthContext'
import {
  cardapioHojeApi,
  cardapioSemanaApi,
  listarCardapiosApi,
  listarInsumosApi,
  listarPratosApi,
  resumoEstoqueApi,
} from '../services/api'
import type {
  CardapioResponse,
  EstoqueResumo,
  InsumoResponse,
  ItemCardapioResponse,
  Papel,
  PratoResponse,
} from '../types'
import './PublicMenuPage.css'

type MenuKey = 'estoque' | 'pratos' | 'cardapios'

interface StatMenuAction {
  label: string
  tooltip: string
  to?: string
  onClick?: () => void
  disabled?: boolean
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

interface TimelineStep {
  id: string
  etapa: string
  titulo: string
  Icon: LucideIcon
  perfisDestaque: Papel[]
  to?: string
  action?: 'modal-cardapio'
}

const FLUXO_SISTEMA: TimelineStep[] = [
  {
    id: 'alimentos-lotes',
    etapa: 'Etapa 01',
    titulo: 'Cadastro de alimentos e lotes',
    Icon: Package,
    perfisDestaque: ['ADMIN', 'ESTOQUISTA'],
    to: '/estoque?tab=resumo',
  },
  {
    id: 'nota-entrada',
    etapa: 'Etapa 02',
    titulo: 'Emissão de nota de entrada',
    Icon: FileInput,
    perfisDestaque: ['ADMIN', 'ESTOQUISTA'],
    to: '/estoque?tab=entrada',
  },
  {
    id: 'cadastro-pratos',
    etapa: 'Etapa 03',
    titulo: 'Cadastro de pratos',
    Icon: UtensilsCrossed,
    perfisDestaque: ['ADMIN', 'NUTRICIONISTA'],
    to: '/pratos',
  },
  {
    id: 'cardapio-semanal',
    etapa: 'Etapa 04',
    titulo: 'Cadastro de cardápio semanal',
    Icon: CalendarDays,
    perfisDestaque: ['ADMIN', 'NUTRICIONISTA'],
    to: '/cardapios',
  },
  {
    id: 'nota-saida',
    etapa: 'Etapa 05',
    titulo: 'Notas',
    Icon: FileOutput,
    perfisDestaque: ['ADMIN', 'NUTRICIONISTA'],
    to: '/retiradas',
  },
  {
    id: 'visualizacao-cardapio',
    etapa: 'Etapa 06',
    titulo: 'Visualização rápida do cardápio',
    Icon: Eye,
    perfisDestaque: ['ADMIN', 'ESTOQUISTA', 'NUTRICIONISTA'],
    action: 'modal-cardapio',
  },
]

function normalizeIsoDate(raw: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw)
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`
  return raw.slice(0, 10)
}

function agruparCardapioPorData(itens: ItemCardapioResponse[]) {
  const itensPorData: Record<string, ItemCardapioResponse[]> = {}
  const tiposPorData = new Map<string, Set<string>>()

  for (const item of itens) {
    if (!item.dia) continue
    const dataIso = normalizeIsoDate(item.dia)
    if (!itensPorData[dataIso]) itensPorData[dataIso] = []
    itensPorData[dataIso].push(item)

    const tipo = item.categoria?.trim() || 'Refeição'
    if (!tiposPorData.has(dataIso)) tiposPorData.set(dataIso, new Set())
    tiposPorData.get(dataIso)!.add(tipo)
  }

  const refeicoesPorData: RefeicoesDia[] = Array.from(tiposPorData.entries()).map(
    ([data, tipos]) => ({
      data,
      tiposRefeicao: Array.from(tipos),
    })
  )

  return { itensPorData, refeicoesPorData }
}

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
            key={action.label}
            type="button"
            aria-disabled={action.disabled || undefined}
            className={`stat-menu-action has-semi-tooltip ${action.disabled ? 'is-restricted' : ''}`}
            data-tooltip={
              action.disabled ? 'Ação fora das permissões do seu perfil' : action.tooltip
            }
            onClick={() => {
              if (action.disabled) return
              setOpenMenu(null)
              if (action.onClick) {
                action.onClick()
              } else if (action.to) {
                onNavigate(action.to)
              }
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
  const isNutri = user?.papel === 'NUTRICIONISTA' || user?.papel === 'ADMIN'

  const [resumo, setResumo] = useState<EstoqueResumo[]>([])
  const [pratos, setPratos] = useState<PratoResponse[]>([])
  const [cardapios, setCardapios] = useState<CardapioResponse[]>([])
  const [insumos, setInsumos] = useState<InsumoResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null)
  const [activeActionId, setActiveActionId] = useState<string | null>(null)
  const [modalCardapioAberto, setModalCardapioAberto] = useState(false)
  const [itensSemana, setItensSemana] = useState<ItemCardapioResponse[]>([])
  const [loadingSemana, setLoadingSemana] = useState(false)

  const handleWeekRangeChange = useCallback((de: string, ate: string) => {
    setLoadingSemana(true)
    cardapioSemanaApi(de, ate)
      .then(setItensSemana)
      .catch(() =>
        cardapioHojeApi()
          .then(setItensSemana)
          .catch(() => setItensSemana([]))
      )
      .finally(() => setLoadingSemana(false))
  }, [])

  const { itensPorData, refeicoesPorData } = useMemo(
    () => agruparCardapioPorData(itensSemana),
    [itensSemana]
  )

  useEffect(() => {
    if (!modalCardapioAberto) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setModalCardapioAberto(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [modalCardapioAberto])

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
          <button
            type="button"
            onClick={() => setModalCardapioAberto(true)}
            className="ed-action-btn group"
          >
            <span>Ver Cardápio Público</span>
            <ArrowRight
              size={15}
              aria-hidden="true"
              className="transition-transform duration-150 ease-out group-hover:translate-x-[3px]"
            />
          </button>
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
                      disabled: !isEstoquista,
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
                      disabled: !isNutri,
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
                      tooltip: 'Abrir prévia rápida do cardápio da semana',
                      onClick: () => setModalCardapioAberto(true),
                      icon: 'eye',
                    },
                    {
                      label: 'Cadastrar novo cardápio',
                      tooltip: 'Ir para o cadastro de cardápio semanal',
                      to: '/cardapios/novo',
                      disabled: !isNutri,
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

          <section aria-labelledby="fluxo-sistema-titulo" className="mb-10">
            <h2 id="fluxo-sistema-titulo" className="section-title">
              Fluxo do Sistema
            </h2>

            <div className="ed-timeline-scroll">
              <ol className="ed-timeline-diagram list-none p-0 m-0">
                {FLUXO_SISTEMA.map((step, index) => {
                  const Icon = step.Icon
                  const podeDestacar = Boolean(user && step.perfisDestaque.includes(user.papel))
                  const isTopBanner = index % 2 === 0
                  const isClickable = podeDestacar && Boolean(step.to || step.action)
                  const bannerClass = `ed-timeline-banner ${
                    isTopBanner ? 'ed-timeline-banner-down' : 'ed-timeline-banner-up'
                  }${isClickable ? ' ed-timeline-banner-btn' : ''}`

                  function handleStepClick() {
                    if (!isClickable) return
                    if (step.to) {
                      navigate(step.to)
                    } else if (step.action === 'modal-cardapio') {
                      setModalCardapioAberto(true)
                    }
                  }

                  const banner = isClickable ? (
                    <button
                      type="button"
                      className={bannerClass}
                      onClick={handleStepClick}
                      aria-label={step.titulo}
                    >
                      <Icon size={28} strokeWidth={1.7} aria-hidden="true" />
                    </button>
                  ) : (
                    <div className={bannerClass} aria-hidden="true">
                      <Icon size={28} strokeWidth={1.7} />
                    </div>
                  )

                  const textBlock = (
                    <div className="ed-timeline-text">
                      <span className="ed-timeline-etapa">{step.etapa}</span>
                      <p className="ed-timeline-label">{step.titulo}</p>
                    </div>
                  )

                  return (
                    <li
                      key={step.id}
                      className={`ed-timeline-col has-semi-tooltip has-semi-tooltip-center ${
                        podeDestacar ? 'is-highlightable' : 'is-restricted'
                      }`}
                      data-tooltip={
                        podeDestacar
                          ? step.titulo
                          : 'Etapa fora das permissões do seu perfil'
                      }
                      aria-disabled={!podeDestacar}
                    >
                      <div className="ed-timeline-slot-top">
                        {isTopBanner ? banner : textBlock}
                      </div>

                      <span className="ed-timeline-node" aria-hidden="true">
                        {index + 1}
                      </span>

                      <div className="ed-timeline-slot-bottom">
                        {isTopBanner ? textBlock : banner}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </div>
          </section>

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
                      <th style={{ width: '90px' }}>Visualizar</th>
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
                          <td>
                            <span className="ed-chip">{lote.lote}</span>
                          </td>
                          <td>
                            {lote.quantidade} {lote.unidade}
                          </td>
                          <td>{lote.validade}</td>
                          <td>
                            <span className={`ed-chip ${isVencido ? 'ed-chip-danger' : 'ed-chip-warning'}`}>
                              {isVencido ? 'Vencido' : 'Vence em breve'}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="ed-icon-btn has-semi-tooltip"
                              onClick={() =>
                                navigate(
                                  `/estoque?tab=insumos&lote=${encodeURIComponent(lote.lote)}&alimento=${encodeURIComponent(lote.alimento)}`
                                )
                              }
                              aria-label={`Visualizar ${lote.alimento} no lote ${lote.lote}`}
                              data-tooltip={`Visualizar ${lote.alimento} (Lote ${lote.lote})`}
                            >
                              <Eye size={16} strokeWidth={1.8} />
                            </button>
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

      <AnimatePresence>
        {modalCardapioAberto && (
          <motion.div
            key="modal-cardapio-semana-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="ed-modal-backdrop"
            onClick={e => {
              if (e.target === e.currentTarget) setModalCardapioAberto(false)
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Cardápio da Semana"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="ed-modal-cardapio-panel public-editorial"
            >
              <button
                type="button"
                className="ed-modal-cardapio-close"
                onClick={() => setModalCardapioAberto(false)}
                aria-label="Fechar cardápio da semana"
              >
                <X size={20} aria-hidden="true" />
              </button>

              <CalendarioSemanal
                refeicoesPorData={refeicoesPorData}
                itensPorData={itensPorData}
                loading={loadingSemana}
                onWeekRangeChange={handleWeekRangeChange}
                compact
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppLayout>
  )
}
