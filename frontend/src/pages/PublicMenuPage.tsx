import { useCallback, useMemo, useState } from 'react'
import CalendarioSemanal from '../components/CalendarioSemanal'
import type { RefeicoesDia } from '../components/CalendarioSemanal'
import FluxoCozinhaSection from '../components/FluxoCozinhaSection'
import HeroSection from '../components/HeroSection'
import { cardapioHojeApi, cardapioSemanaApi } from '../services/api'
import type { ItemCardapioResponse } from '../types'
import './PublicMenuPage.css'

function normalizeIsoDate(raw: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw)
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`
  return raw.slice(0, 10)
}

function agruparPorData(itens: ItemCardapioResponse[]) {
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

export default function PublicMenuPage() {
  const [itens, setItens] = useState<ItemCardapioResponse[]>([])
  const [loading, setLoading] = useState(true)

  const handleWeekRangeChange = useCallback((de: string, ate: string) => {
    setLoading(true)
    cardapioSemanaApi(de, ate)
      .then(setItens)
      .catch(() =>
        cardapioHojeApi()
          .then(setItens)
          .catch(() => setItens([]))
      )
      .finally(() => setLoading(false))
  }, [])

  const { itensPorData, refeicoesPorData } = useMemo(() => agruparPorData(itens), [itens])

  return (
    <div className="public-editorial min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <main className="flex-1">
        {/* Hero em tela cheia sem cabeçalho nem divisória */}
        <HeroSection />

        {/* Zona de transição perceptual oklab: Hero → Calendário */}
        <div aria-hidden="true" className="section-transition section-transition-hero-cal" />

        {/* Seção Calendário Semanal sem bordas nem sombras + Modal de Avaliação */}
        <CalendarioSemanal
          refeicoesPorData={refeicoesPorData}
          itensPorData={itensPorData}
          loading={loading}
          onWeekRangeChange={handleWeekRangeChange}
        />

        {/* Zona de transição perceptual oklab: Calendário → Fluxo da Cozinha */}
        <div aria-hidden="true" className="section-transition section-transition-cal-fluxo" />
      </main>

      {/* Cards Fluxo da Cozinha + Rodapé semitransparente */}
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
    </div>
  )
}
