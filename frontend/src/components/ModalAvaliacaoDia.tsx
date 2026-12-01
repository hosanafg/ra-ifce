import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, Star, X } from 'lucide-react'
import {
  buscarAvaliacoesVisitanteApi,
  enviarAvaliacoesPratoApi,
  getOrCreateClienteToken,
} from '../services/api'
import type { ItemCardapioResponse } from '../types'

interface ModalAvaliacaoDiaProps {
  dataIso: string | null
  itensDia: ItemCardapioResponse[]
  onClose: () => void
}

function formatFullDatePtBr(dataIso: string): string {
  const [y, m, d] = dataIso.split('-').map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

interface StarRatingRowProps {
  pratoNome: string
  value: number
  onChange: (nota: number) => void
  shouldReduceMotion: boolean
}

function StarRatingRow({
  pratoNome,
  value,
  onChange,
  shouldReduceMotion,
}: StarRatingRowProps) {
  const [hoverVal, setHoverVal] = useState<number>(0)
  const [pulseStar, setPulseStar] = useState<number | null>(null)
  const buttonsRef = useRef<Array<HTMLButtonElement | null>>([])

  function selectStar(n: number) {
    // Clicar na mesma nota não remove; permite alterar a nota
    if (n !== value) {
      onChange(n)
    }
    if (!shouldReduceMotion) {
      setPulseStar(n)
      window.setTimeout(() => setPulseStar(null), 260)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, current: number) {
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      next = Math.min(5, (value || current) + 1)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      next = Math.max(1, (value || current) - 1)
    } else if (e.key === 'Home') {
      next = 1
    } else if (e.key === 'End') {
      next = 5
    }
    if (next !== null) {
      e.preventDefault()
      selectStar(next)
      buttonsRef.current[next - 1]?.focus()
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={`Avaliação para ${pratoNome}`}
      className="inline-flex items-center gap-1 shrink-0"
      onMouseLeave={() => setHoverVal(0)}
    >
      {[1, 2, 3, 4, 5].map(n => {
        const isFilled = n <= value
        const isPreview = hoverVal > 0 && n <= hoverVal && !isFilled
        const isChecked = value === n
        const tabIndex = value === 0 ? (n === 1 ? 0 : -1) : isChecked ? 0 : -1

        const strokeColor = isPreview
          ? '#D7DC9A'
          : isFilled
            ? '#C4B25E'
            : 'rgba(201, 183, 155, 0.6)'
        const fillColor = isPreview ? '#D7DC9A' : isFilled ? '#C4B25E' : 'transparent'

        return (
          <motion.button
            key={n}
            ref={el => {
              buttonsRef.current[n - 1] = el
            }}
            type="button"
            role="radio"
            aria-checked={isChecked}
            aria-label={`${n} de 5 estrelas`}
            tabIndex={tabIndex}
            onMouseEnter={() => setHoverVal(n)}
            onClick={() => selectStar(n)}
            onKeyDown={e => handleKeyDown(e, n)}
            animate={
              pulseStar === n && !shouldReduceMotion
                ? { scale: [1, 1.2, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="p-0.5 rounded-[6px] bg-transparent border-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032]"
          >
            <Star
              size={24}
              strokeWidth={1.8}
              style={{
                color: strokeColor,
                fill: fillColor,
                transition: 'color 140ms ease-out, fill 140ms ease-out',
              }}
              aria-hidden="true"
            />
          </motion.button>
        )
      })}
    </div>
  )
}

export default function ModalAvaliacaoDia({
  dataIso,
  itensDia,
  onClose,
}: ModalAvaliacaoDiaProps) {
  const shouldReduceMotion = useReducedMotion() ?? false
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  const [notas, setNotas] = useState<Record<number, number>>({})
  const [carregandoNotas, setCarregandoNotas] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [confirmado, setConfirmado] = useState(false)
  const [erro, setErro] = useState('')

  // Agrupar pratos únicos por tipo de refeição
  const grupos = useMemo(() => {
    const map = new Map<string, Array<{ pratoId: number; prato: string; tipoRefeicao: string }>>()
    const vistos = new Set<number>()
    for (const item of itensDia) {
      if (vistos.has(item.pratoId)) continue
      vistos.add(item.pratoId)
      const tipo = item.categoria?.trim() || 'Refeição'
      if (!map.has(tipo)) map.set(tipo, [])
      map.get(tipo)!.push({ pratoId: item.pratoId, prato: item.prato, tipoRefeicao: tipo })
    }
    return Array.from(map.entries())
  }, [itensDia])

  // Carregar notas anteriores do visitante ao abrir
  useEffect(() => {
    if (!dataIso) return
    setConfirmado(false)
    setErro('')
    setNotas({})

    const token = getOrCreateClienteToken()
    setCarregandoNotas(true)
    buscarAvaliacoesVisitanteApi(dataIso, token)
      .then(lista => {
        const mapa: Record<number, number> = {}
        for (const a of lista) {
          mapa[a.pratoId] = a.nota
        }
        setNotas(mapa)
      })
      .catch(() => {})
      .finally(() => setCarregandoNotas(false))
  }, [dataIso])

  // Foco inicial, Esc e focus trap dentro do modal
  useEffect(() => {
    if (!dataIso) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeBtnRef.current?.focus(), 30)

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]):not([tabindex="-1"]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [dataIso, onClose])

  const notasSelecionadas = useMemo(
    () =>
      Object.entries(notas)
        .filter(([, n]) => n >= 1 && n <= 5)
        .map(([pratoId, nota]) => ({ pratoId: Number(pratoId), nota })),
    [notas]
  )

  async function handleEnviar() {
    if (!dataIso || notasSelecionadas.length === 0) return
    setEnviando(true)
    setErro('')
    setConfirmado(false)

    try {
      const token = getOrCreateClienteToken()
      const tipoPorPrato = new Map<number, string>()
      for (const [, pratosGrupo] of grupos) {
        for (const p of pratosGrupo) tipoPorPrato.set(p.pratoId, p.tipoRefeicao)
      }

      await enviarAvaliacoesPratoApi(
        token,
        notasSelecionadas.map(item => ({
          pratoId: item.pratoId,
          data: dataIso,
          nota: item.nota,
          tipoRefeicao: tipoPorPrato.get(item.pratoId) ?? 'Refeição',
        }))
      )
      setConfirmado(true)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível enviar as avaliações.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <AnimatePresence>
      {dataIso && (
        <motion.div
          key="avaliacao-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          style={{
            backgroundColor: 'rgba(26, 48, 30, 0.45)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
          }}
        >
          <motion.div
            ref={dialogRef}
            layoutId={shouldReduceMotion ? undefined : `dia-${dataIso}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-avaliacao-titulo"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-[520px] max-h-[85vh] overflow-y-auto rounded-[20px] border-0 p-6 sm:p-7"
            style={{
              backgroundColor: 'var(--ed-surface)',
              color: 'var(--ed-ink)',
              boxShadow: '0 12px 40px rgba(26, 48, 30, 0.18)',
            }}
          >
            {/* Cabeçalho */}
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <p
                  className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] mb-1"
                  style={{ color: 'var(--ed-muted)' }}
                >
                  Avaliação do cardápio
                </p>
                <h3
                  id="modal-avaliacao-titulo"
                  className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] capitalize leading-snug"
                  style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}
                >
                  {formatFullDatePtBr(dataIso)}
                </h3>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Fechar modal"
                className="w-9 h-9 rounded-full border-0 bg-transparent inline-flex items-center justify-center cursor-pointer transition-colors duration-150 hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032]"
                style={{ color: 'var(--ed-ink)' }}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            {/* Corpo */}
            {grupos.length === 0 ? (
              <p className="py-6 text-sm" style={{ color: 'var(--ed-muted)' }}>
                Nenhum prato cadastrado para este dia.
              </p>
            ) : (
              <div className="space-y-6">
                {grupos.map(([tipo, pratosGrupo]) => (
                  <div key={tipo}>
                    <h4
                      className="text-xs font-semibold uppercase tracking-[0.14em] mb-3"
                      style={{ color: 'var(--ed-muted)' }}
                    >
                      {tipo}
                    </h4>

                    <ul className="space-y-2.5 list-none p-0 m-0">
                      {pratosGrupo.map(p => (
                        <li
                          key={p.pratoId}
                          className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3 rounded-[12px]"
                          style={{ backgroundColor: 'var(--ed-chip-bg)' }}
                        >
                          <span className="text-[0.95rem] font-medium leading-snug">
                            {p.prato}
                          </span>
                          <StarRatingRow
                            pratoNome={p.prato}
                            value={notas[p.pratoId] ?? 0}
                            onChange={nota => {
                              setConfirmado(false)
                              setNotas(prev => ({ ...prev, [p.pratoId]: nota }))
                            }}
                            shouldReduceMotion={shouldReduceMotion}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                {erro && (
                  <p className="text-sm font-medium text-[#b83227]" role="alert">
                    {erro}
                  </p>
                )}

                {/* Rodapé com botão de envio e confirmação */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-h-[24px] flex items-center">
                    <AnimatePresence>
                      {confirmado && (
                        <motion.span
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.25 }}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold"
                          style={{ color: 'var(--ed-ink)' }}
                          role="status"
                        >
                          <Check size={16} className="text-[#C1D032]" aria-hidden="true" />
                          Obrigado pela avaliação
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>

                  <button
                    type="button"
                    onClick={handleEnviar}
                    disabled={enviando || carregandoNotas || notasSelecionadas.length === 0}
                    className="h-[44px] px-5 rounded-[10px] border-0 text-sm font-medium cursor-pointer transition-all duration-150 ease-out hover:-translate-y-[1px] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1D032] focus-visible:ring-offset-2"
                    style={{
                      backgroundColor: '#1A301E',
                      color: '#D7DC9A',
                    }}
                  >
                    {enviando ? 'Enviando...' : 'Enviar avaliações'}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
