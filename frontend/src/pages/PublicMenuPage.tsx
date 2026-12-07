import { useCallback, useMemo, useState } from 'react'
import CalendarioSemanal from '../components/CalendarioSemanal'
import type { RefeicoesDia } from '../components/CalendarioSemanal'
import FluxoCozinhaSection from '../components/FluxoCozinhaSection'
import HeroSection from '../components/HeroSection'
import SiteFooter from '../components/SiteFooter'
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
      <main className="flex-1 overflow-x-clip">
        {/* Hero em tela cheia sem cabeçalho nem divisória */}
        <HeroSection />

        {/* Seção Calendário Semanal (mesma cor única de fundo + semicírculos 180° nas laterais) */}
        <CalendarioSemanal
          refeicoesPorData={refeicoesPorData}
          itensPorData={itensPorData}
          loading={loading}
          onWeekRangeChange={handleWeekRangeChange}
        />
      </main>

      {/* Cards Fluxo da Cozinha + Rodapé compartilhado */}
      <FluxoCozinhaSection footer={<SiteFooter />} />
    </div>
  )
}
