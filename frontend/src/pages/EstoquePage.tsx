import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowDownAZ,
  ArrowUpAZ,
  ArrowUpDown,
  CalendarDays,
  CheckCircle2,
  LayoutGrid,
  Package,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react'
import AppLayout from '../components/AppLayout'
import { useAuth } from '../contexts/AuthContext'
import {
  atualizarAlimentoApi,
  criarAlimentoApi,
  excluirAlimentoApi,
  listarAlimentosApi,
  listarInsumosApi,
  registrarEntradaApi,
  resumoEstoqueApi,
} from '../services/api'
import type { AlimentoResponse, EstoqueResumo, InsumoResponse } from '../types'

const CATEGORIAS_ALIMENTO = [
  'Proteína',
  'Guarnição',
  'Salada',
  'Tempero',
  'Grãos e Cereais',
  'Hortifrúti',
  'Laticínios',
  'Bebida',
  'Outros',
] as const

type SortDir = 'asc' | 'desc'
type InsumoSortField = 'alimento' | 'dataEntrada' | 'validade'

interface ItemForm {
  modo: 'existente' | 'novo'
  alimentoId: string
  novoNome: string
  novaUnidade: string
  novaCategoria: string
  quantidade: string
  lote: string
  validade: string
}

const emptyItem = (): ItemForm => ({
  modo: 'existente',
  alimentoId: '',
  novoNome: '',
  novaUnidade: 'kg',
  novaCategoria: '',
  quantidade: '',
  lote: '',
  validade: '',
})

function toLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function EstoquePage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const shouldReduceMotion = useReducedMotion() ?? false
  const isEstoquista = user?.papel === 'ESTOQUISTA' || user?.papel === 'ADMIN'

  const rawTabParam = params.get('tab') || 'resumo'
  const tabParam =
    !isEstoquista && (rawTabParam === 'insumos' || rawTabParam === 'entrada')
      ? 'resumo'
      : rawTabParam
  const loteParam = params.get('lote')?.trim() || ''
  const alimentoParam = params.get('alimento')?.trim() || ''
  const [tab, setTab] = useState(tabParam)

  const [resumo, setResumo] = useState<EstoqueResumo[]>([])
  const [insumos, setInsumos] = useState<InsumoResponse[]>([])
  const [alimentos, setAlimentos] = useState<AlimentoResponse[]>([])
  const [busca, setBusca] = useState('')
  const [dataEntradaInicio, setDataEntradaInicio] = useState('')
  const [dataEntradaFim, setDataEntradaFim] = useState('')
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [toast, setToast] = useState('')

  // Ordenação e visualização
  const [resumoSortDir, setResumoSortDir] = useState<SortDir>('asc')
  const [insumoSortField, setInsumoSortField] = useState<InsumoSortField>('validade')
  const [insumoSortDir, setInsumoSortDir] = useState<SortDir>('asc')
  const [insumoView, setInsumoView] = useState<'tabela' | 'cards'>('tabela')
  const [alimentosView, setAlimentosView] = useState<'tabela' | 'cards'>('tabela')
  const [alimentosSortDir, setAlimentosSortDir] = useState<SortDir>('asc')

  // Novo alimento
  const [nomeAlimento, setNomeAlimento] = useState('')
  const [unidadeAlimento, setUnidadeAlimento] = useState('kg')
  const [categoriaAlimento, setCategoriaAlimento] = useState('')
  const [salvandoAlimento, setSalvandoAlimento] = useState(false)

  // Editar alimento
  const [editandoAlimento, setEditandoAlimento] = useState<AlimentoResponse | null>(null)
  const [editNomeAlimento, setEditNomeAlimento] = useState('')
  const [editUnidadeAlimento, setEditUnidadeAlimento] = useState('')
  const [editCategoriaAlimento, setEditCategoriaAlimento] = useState('')
  const [erroEditAlimento, setErroEditAlimento] = useState('')
  const [salvandoEditAlimento, setSalvandoEditAlimento] = useState(false)

  // Nova entrada
  const [dataEntrada, setDataEntrada] = useState(() => toLocalIsoDate())
  const [itensEntrada, setItensEntrada] = useState<ItemForm[]>([emptyItem()])
  const [salvandoEntrada, setSalvandoEntrada] = useState(false)

  useEffect(() => {
    setTab(tabParam)
  }, [tabParam])

  useEffect(() => {
    if (!editandoAlimento) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setEditandoAlimento(null)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [editandoAlimento])

  function changeTab(next: string) {
    setTab(next)
    setParams({ tab: next })
  }

  function limparFiltroLoteAlimento() {
    setParams({ tab: 'insumos' })
  }

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }

  async function carregarTudo(filtrosData?: { inicio?: string; fim?: string }) {
    setLoading(true)
    setErro('')
    try {
      const inicio = filtrosData ? filtrosData.inicio : dataEntradaInicio
      const fim = filtrosData ? filtrosData.fim : dataEntradaFim
      const promises: Promise<unknown>[] = [
        resumoEstoqueApi().then(setResumo),
        listarAlimentosApi().then(setAlimentos),
      ]
      if (isEstoquista) {
        promises.push(
          listarInsumosApi({
            dataEntradaInicio: inicio || undefined,
            dataEntradaFim: fim || undefined,
          }).then(setInsumos)
        )
      }
      await Promise.all(promises)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao carregar estoque')
    } finally {
      setLoading(false)
    }
  }

  async function carregarInsumosComFiltro(inicio: string, fim: string) {
    if (!isEstoquista) return
    setErro('')
    try {
      const lista = await listarInsumosApi({
        dataEntradaInicio: inicio || undefined,
        dataEntradaFim: fim || undefined,
      })
      setInsumos(lista)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao filtrar lotes por data de entrada')
    }
  }

  useEffect(() => {
    carregarTudo()
  }, [isEstoquista])

  function abrirEditarAlimento(alimento: AlimentoResponse) {
    setEditandoAlimento(alimento)
    setEditNomeAlimento(alimento.nome)
    setEditUnidadeAlimento(alimento.unidade)
    setEditCategoriaAlimento(alimento.categoria ?? '')
    setErroEditAlimento('')
  }

  async function handleSalvarEdicaoAlimento(e: React.FormEvent) {
    e.preventDefault()
    if (!editandoAlimento) return
    setSalvandoEditAlimento(true)
    setErroEditAlimento('')
    try {
      await atualizarAlimentoApi(editandoAlimento.id, {
        nome: editNomeAlimento.trim(),
        unidade: editUnidadeAlimento.trim() || editandoAlimento.unidade,
        categoria: editCategoriaAlimento.trim() || null,
      })
      setEditandoAlimento(null)
      await carregarTudo()
      showToast('Alimento atualizado com sucesso!')
    } catch (err) {
      setErroEditAlimento(err instanceof Error ? err.message : 'Erro ao atualizar alimento')
    } finally {
      setSalvandoEditAlimento(false)
    }
  }

  async function handleExcluirAlimento(alimento: AlimentoResponse) {
    if (!confirm(`Deseja realmente apagar o alimento "${alimento.nome}"?`)) return
    setErro('')
    try {
      await excluirAlimentoApi(alimento.id)
      await carregarTudo()
      showToast(`Alimento "${alimento.nome}" apagado!`)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível apagar o alimento')
    }
  }

  async function handleCriarAlimento(e: React.FormEvent) {
    e.preventDefault()
    setSalvandoAlimento(true)
    setErro('')
    try {
      await criarAlimentoApi({
        nome: nomeAlimento.trim(),
        unidade: unidadeAlimento.trim() || 'kg',
        categoria: categoriaAlimento.trim() || null,
      })
      setNomeAlimento('')
      setUnidadeAlimento('kg')
      setCategoriaAlimento('')
      await carregarTudo()
      showToast('Alimento cadastrado com sucesso!')
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao cadastrar alimento')
    } finally {
      setSalvandoAlimento(false)
    }
  }

  async function handleRegistrarEntrada(e: React.FormEvent) {
    e.preventDefault()
    setSalvandoEntrada(true)
    setErro('')
    try {
      const itens = itensEntrada.map(it => ({
        alimentoId: it.modo === 'existente' ? Number(it.alimentoId) : null,
        novoAlimento:
          it.modo === 'novo'
            ? {
                nome: it.novoNome.trim(),
                unidade: it.novaUnidade.trim() || 'kg',
                categoria: it.novaCategoria.trim() || null,
              }
            : null,
        quantidade: Number(it.quantidade),
        lote: it.lote.trim(),
        validade: it.validade,
      }))
      const res = await registrarEntradaApi({ dataEntrada, itens })
      setItensEntrada([emptyItem()])
      await carregarTudo()
      showToast(`Nota de entrada #${res.notaId} registrada com ${res.insumos.length} lote(s)!`)
      changeTab('insumos')
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao registrar nota de entrada')
    } finally {
      setSalvandoEntrada(false)
    }
  }

  function handleSortInsumos(field: InsumoSortField) {
    if (insumoSortField === field) {
      setInsumoSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setInsumoSortField(field)
      setInsumoSortDir('asc')
    }
  }

  const hojeStr = toLocalIsoDate()

  const resumoOrdenado = useMemo(() => {
    const filtrados = resumo.filter(r =>
      r.alimento.toLowerCase().includes(busca.toLowerCase())
    )
    return [...filtrados].sort((a, b) => {
      const cmp = a.alimento.localeCompare(b.alimento, 'pt-BR', { sensitivity: 'base' })
      return resumoSortDir === 'asc' ? cmp : -cmp
    })
  }, [resumo, busca, resumoSortDir])

  const insumosOrdenados = useMemo(() => {
    let filtrados = insumos

    // 1º: filtra pela tag do lote; 2º: faz a conferência pelo nome do alimento
    if (loteParam) {
      const loteLower = loteParam.toLowerCase()
      const porLote = filtrados.filter(i => i.lote.trim().toLowerCase() === loteLower)
      if (alimentoParam) {
        const alimentoLower = alimentoParam.toLowerCase()
        const conferidos = porLote.filter(i => i.alimento.trim().toLowerCase() === alimentoLower)
        filtrados = conferidos.length > 0 ? conferidos : porLote
      } else {
        filtrados = porLote
      }
    }

    if (busca.trim()) {
      const q = busca.toLowerCase()
      filtrados = filtrados.filter(
        i =>
          i.alimento.toLowerCase().includes(q) ||
          i.lote.toLowerCase().includes(q)
      )
    }

    return [...filtrados].sort((a, b) => {
      let cmp = 0
      if (insumoSortField === 'alimento') {
        cmp = a.alimento.localeCompare(b.alimento, 'pt-BR', { sensitivity: 'base' })
      } else if (insumoSortField === 'dataEntrada') {
        cmp = a.dataEntrada.localeCompare(b.dataEntrada)
      } else {
        cmp = a.validade.localeCompare(b.validade)
      }
      return insumoSortDir === 'asc' ? cmp : -cmp
    })
  }, [insumos, busca, loteParam, alimentoParam, insumoSortField, insumoSortDir])

  const insumosPorLote = useMemo(() => {
    const map = new Map<string, InsumoResponse[]>()
    for (const item of insumosOrdenados) {
      const key = item.lote.trim() || 'Sem lote'
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(item)
    }
    return Array.from(map.entries())
  }, [insumosOrdenados])

  const alimentosOrdenados = useMemo(() => {
    const q = busca.toLowerCase()
    const filtrados = alimentos.filter(
      a =>
        a.nome.toLowerCase().includes(q) ||
        (a.categoria ?? '').toLowerCase().includes(q)
    )
    return [...filtrados].sort((a, b) => {
      const cmp = a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' })
      return alimentosSortDir === 'asc' ? cmp : -cmp
    })
  }, [alimentos, busca, alimentosSortDir])

  const alimentosPorCategoria = useMemo(() => {
    const map = new Map<string, AlimentoResponse[]>()
    for (const a of alimentosOrdenados) {
      const cat = a.categoria?.trim() || 'Sem categoria'
      if (!map.has(cat)) map.set(cat, [])
      map.get(cat)!.push(a)
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === 'Sem categoria') return 1
      if (b === 'Sem categoria') return -1
      return a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })
    })
  }, [alimentosOrdenados])

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <p className="ed-panel-kicker">
            <span aria-hidden="true" className="ed-panel-kicker-line" />
            Controle de estoque
          </p>
          <h1 className="page-title">Estoque &amp; Insumos</h1>
          <p className="page-subtitle">
            Controle de alimentos, lotes com validade (PEPS) e notas de entrada
          </p>
        </div>
      </div>

      <div className="ed-tabs" role="tablist" aria-label="Abas de estoque">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'resumo'}
          className={`ed-tab-btn ${tab === 'resumo' ? 'active' : ''}`}
          onClick={() => changeTab('resumo')}
        >
          Resumo Disponível
        </button>
        {isEstoquista && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'insumos'}
            className={`ed-tab-btn ${tab === 'insumos' ? 'active' : ''}`}
            onClick={() => changeTab('insumos')}
          >
            Lotes em Estoque
          </button>
        )}
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'alimentos'}
          className={`ed-tab-btn ${tab === 'alimentos' ? 'active' : ''}`}
          onClick={() => changeTab('alimentos')}
        >
          Alimentos
        </button>
        {isEstoquista && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'entrada'}
            className={`ed-tab-btn ${tab === 'entrada' ? 'active' : ''}`}
            onClick={() => changeTab('entrada')}
          >
            <Plus size={15} /> Nova Nota de Entrada
          </button>
        )}
      </div>

      {erro && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={17} className="alert-icon" />
          <span>{erro}</span>
        </div>
      )}

      {(tab === 'resumo' || tab === 'insumos' || tab === 'alimentos') && (
        <div
          className="ed-panel-card"
          style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}
        >
          <div
            className="row-actions"
            style={{ alignItems: 'flex-end', justifyContent: 'space-between', gap: '0.85rem' }}
          >
            <div className="row-actions" style={{ alignItems: 'flex-end', gap: '0.85rem', flex: 1 }}>
              <div className="ed-field" style={{ flex: '1 1 230px', maxWidth: '320px' }}>
                <label className="ed-field-label" htmlFor="filtro-busca">
                  {tab === 'insumos'
                    ? 'Buscar por alimento ou lote'
                    : tab === 'alimentos'
                      ? 'Buscar por nome ou categoria'
                      : 'Buscar alimento'}
                </label>
                <div className="field-input-wrap">
                  <span className="field-input-icon"><Search size={16} /></span>
                  <input
                    id="filtro-busca"
                    type="text"
                    className="ed-field-input has-icon-left"
                    style={{ backgroundColor: 'var(--ed-surface)', paddingLeft: '2.5rem' }}
                    placeholder={
                      tab === 'insumos'
                        ? 'Filtrar por alimento ou lote...'
                        : tab === 'alimentos'
                          ? 'Filtrar por nome ou categoria...'
                          : 'Filtrar por nome...'
                    }
                    value={busca}
                    onChange={e => setBusca(e.target.value)}
                  />
                </div>
              </div>

              {tab === 'resumo' && (
                <button
                  type="button"
                  className="ed-action-btn"
                  style={{ height: '44px' }}
                  onClick={() => setResumoSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))}
                >
                  {resumoSortDir === 'asc' ? <ArrowDownAZ size={16} /> : <ArrowUpAZ size={16} />}
                  Ordem {resumoSortDir === 'asc' ? 'A–Z' : 'Z–A'}
                </button>
              )}

              {tab === 'insumos' && isEstoquista && (
                <>
                  <div className="ed-field" style={{ minWidth: '165px' }}>
                    <label
                      className="ed-field-label"
                      htmlFor="filtro-entrada-inicio"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                    >
                      <CalendarDays size={13} /> Entrada (de)
                    </label>
                    <input
                      id="filtro-entrada-inicio"
                      type="date"
                      className="ed-field-input"
                      style={{ backgroundColor: 'var(--ed-surface)' }}
                      value={dataEntradaInicio}
                      onChange={e => {
                        const next = e.target.value
                        setDataEntradaInicio(next)
                        carregarInsumosComFiltro(next, dataEntradaFim)
                      }}
                    />
                  </div>

                  <div className="ed-field" style={{ minWidth: '165px' }}>
                    <label
                      className="ed-field-label"
                      htmlFor="filtro-entrada-fim"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                    >
                      <CalendarDays size={13} /> Entrada (até)
                    </label>
                    <input
                      id="filtro-entrada-fim"
                      type="date"
                      className="ed-field-input"
                      style={{ backgroundColor: 'var(--ed-surface)' }}
                      value={dataEntradaFim}
                      onChange={e => {
                        const next = e.target.value
                        setDataEntradaFim(next)
                        carregarInsumosComFiltro(dataEntradaInicio, next)
                      }}
                    />
                  </div>

                  {(dataEntradaInicio || dataEntradaFim) && (
                    <button
                      type="button"
                      className="ed-btn-ghost"
                      onClick={() => {
                        setDataEntradaInicio('')
                        setDataEntradaFim('')
                        carregarInsumosComFiltro('', '')
                      }}
                    >
                      <X size={15} /> Limpar datas
                    </button>
                  )}

                  <div className="ed-field" style={{ minWidth: '185px' }}>
                    <label className="ed-field-label" htmlFor="insumo-ordenar">
                      Ordenar por
                    </label>
                    <select
                      id="insumo-ordenar"
                      className="ed-field-input"
                      style={{ backgroundColor: 'var(--ed-surface)' }}
                      value={insumoSortField}
                      onChange={e => setInsumoSortField(e.target.value as InsumoSortField)}
                    >
                      <option value="alimento">Ordem alfabética</option>
                      <option value="dataEntrada">Data de entrada</option>
                      <option value="validade">Vencimento</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    className="ed-action-btn has-semi-tooltip"
                    style={{ height: '44px' }}
                    onClick={() => setInsumoSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))}
                    data-tooltip="Inverter direção da ordenação"
                  >
                    <ArrowUpDown size={15} />
                    {insumoSortDir === 'asc' ? 'Crescente' : 'Decrescente'}
                  </button>
                </>
              )}

              {tab === 'alimentos' && (
                <button
                  type="button"
                  className="ed-action-btn"
                  style={{ height: '44px' }}
                  onClick={() => setAlimentosSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))}
                >
                  {alimentosSortDir === 'asc' ? <ArrowDownAZ size={16} /> : <ArrowUpAZ size={16} />}
                  Ordem {alimentosSortDir === 'asc' ? 'A–Z' : 'Z–A'}
                </button>
              )}
            </div>

            {tab === 'insumos' && isEstoquista && (
              <div className="ed-segmented" role="group" aria-label="Modo de visualização de lotes">
                <button
                  type="button"
                  className={`ed-segmented-btn ${insumoView === 'tabela' ? 'active' : ''}`}
                  onClick={() => setInsumoView('tabela')}
                >
                  <Table2 size={15} /> Tabela
                </button>
                <button
                  type="button"
                  className={`ed-segmented-btn ${insumoView === 'cards' ? 'active' : ''}`}
                  onClick={() => setInsumoView('cards')}
                >
                  <LayoutGrid size={15} /> Cards por Lote
                </button>
              </div>
            )}

            {tab === 'alimentos' && (
              <div className="ed-segmented" role="group" aria-label="Modo de visualização de alimentos">
                <button
                  type="button"
                  className={`ed-segmented-btn ${alimentosView === 'tabela' ? 'active' : ''}`}
                  onClick={() => setAlimentosView('tabela')}
                >
                  <Table2 size={15} /> Tabela
                </button>
                <button
                  type="button"
                  className={`ed-segmented-btn ${alimentosView === 'cards' ? 'active' : ''}`}
                  onClick={() => setAlimentosView('cards')}
                >
                  <LayoutGrid size={15} /> Cards por Categoria
                </button>
              </div>
            )}
          </div>

          {tab === 'insumos' && isEstoquista && loteParam && (
            <div
              className="row-actions"
              style={{
                marginTop: '0.85rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--ed-chip-bg)',
                justifyContent: 'space-between',
              }}
            >
              <div className="row-actions" style={{ gap: '0.45rem' }}>
                <span className="ed-field-label">Conferência ativa:</span>
                <span className="ed-chip ed-chip-accent">Lote {loteParam}</span>
                {alimentoParam && (
                  <span className="ed-chip">Alimento: {alimentoParam}</span>
                )}
              </div>
              <button
                type="button"
                className="ed-btn-ghost"
                style={{ height: '34px', padding: '0 0.75rem', fontSize: '0.82rem' }}
                onClick={limparFiltroLoteAlimento}
              >
                <X size={14} /> Mostrar todos os lotes
              </button>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="ed-panel-card empty-state">Carregando dados do estoque...</div>
      ) : tab === 'resumo' ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>
                  <button
                    type="button"
                    className="ed-th-sort"
                    onClick={() => setResumoSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))}
                  >
                    Alimento
                    {resumoSortDir === 'asc' ? <ArrowDownAZ size={14} /> : <ArrowUpAZ size={14} />}
                  </button>
                </th>
                <th>Unidade</th>
                <th>Quantidade Disponível</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {resumoOrdenado.length === 0 ? (
                <tr>
                  <td colSpan={4} className="empty-state">Nenhum alimento encontrado.</td>
                </tr>
              ) : (
                resumoOrdenado.map(item => (
                  <tr key={item.alimentoId}>
                    <td><strong>{item.alimento}</strong></td>
                    <td>{item.unidade}</td>
                    <td>{item.quantidadeDisponivel}</td>
                    <td>
                      <span
                        className={`ed-chip ${
                          Number(item.quantidadeDisponivel) > 0 ? 'ed-chip-accent' : 'ed-chip-danger'
                        }`}
                      >
                        {Number(item.quantidadeDisponivel) > 0 ? 'Disponível' : 'Sem estoque'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : tab === 'insumos' && isEstoquista ? (
        insumoView === 'tabela' ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    <button
                      type="button"
                      className="ed-th-sort"
                      onClick={() => handleSortInsumos('alimento')}
                    >
                      Alimento
                      <ArrowUpDown size={13} />
                    </button>
                  </th>
                  <th>Lote</th>
                  <th>Quantidade</th>
                  <th>
                    <button
                      type="button"
                      className="ed-th-sort"
                      onClick={() => handleSortInsumos('dataEntrada')}
                    >
                      Data Entrada
                      <ArrowUpDown size={13} />
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className="ed-th-sort"
                      onClick={() => handleSortInsumos('validade')}
                    >
                      Validade
                      <ArrowUpDown size={13} />
                    </button>
                  </th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {insumosOrdenados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="empty-state">Nenhum lote em estoque.</td>
                  </tr>
                ) : (
                  insumosOrdenados.map(ins => {
                    const vencido = ins.validade < hojeStr
                    return (
                      <tr key={ins.id}>
                        <td><strong>{ins.alimento}</strong></td>
                        <td><span className="ed-chip">{ins.lote}</span></td>
                        <td>{ins.quantidade} {ins.unidade}</td>
                        <td>{ins.dataEntrada}</td>
                        <td>{ins.validade}</td>
                        <td>
                          <span className={`ed-chip ${vencido ? 'ed-chip-danger' : 'ed-chip-accent'}`}>
                            {vencido ? 'Vencido' : 'Válido'}
                          </span>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : insumosPorLote.length === 0 ? (
          <div className="ed-panel-card empty-state">Nenhum lote em estoque.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {insumosPorLote.map(([lote, itens]) => {
              const temVencido = itens.some(i => i.validade < hojeStr)
              return (
                <article key={lote} className="ed-group-card">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="ed-field-label">Lote</p>
                      <h3
                        className="text-xl font-semibold tracking-[-0.02em] mt-0.5"
                        style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}
                      >
                        {lote}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="ed-chip">
                        {itens.length} {itens.length === 1 ? 'item' : 'itens'}
                      </span>
                      <span className={`ed-chip ${temVencido ? 'ed-chip-danger' : 'ed-chip-accent'}`}>
                        {temVencido ? 'Atenção' : 'Válido'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {itens.map(ins => {
                      const vencido = ins.validade < hojeStr
                      return (
                        <div key={ins.id} className="ed-group-row">
                          <div className="min-w-0">
                            <p className="font-semibold text-sm truncate" style={{ color: 'var(--ed-ink)' }}>
                              {ins.alimento}
                            </p>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--ed-muted)' }}>
                              Entrada: {ins.dataEntrada} · Validade: {ins.validade}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className="text-sm font-bold" style={{ color: 'var(--ed-ink)' }}>
                              {ins.quantidade} {ins.unidade}
                            </span>
                            <span className={`ed-chip ${vencido ? 'ed-chip-danger' : 'ed-chip-accent'}`}>
                              {vencido ? 'Vencido' : 'Válido'}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </article>
              )
            })}
          </div>
        )
      ) : tab === 'alimentos' ? (
        <div className="form-stack" style={{ gap: '1.25rem' }}>
          {isEstoquista && (
            <section className="ed-panel-card">
              <p className="ed-field-label" style={{ marginBottom: '0.3rem' }}>
                Novo registro
              </p>
              <h2 className="section-title" style={{ marginBottom: '1rem' }}>
                Cadastrar Alimento
              </h2>
              <form onSubmit={handleCriarAlimento} className="form-grid-2" style={{ alignItems: 'end' }}>
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="alimento-nome">Nome do alimento</label>
                  <input
                    id="alimento-nome"
                    className="ed-field-input"
                    style={{ backgroundColor: 'var(--ed-surface)' }}
                    value={nomeAlimento}
                    onChange={e => setNomeAlimento(e.target.value)}
                    placeholder="Ex.: Arroz branco"
                    required
                    maxLength={100}
                  />
                </div>
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="alimento-categoria">Categoria</label>
                  <select
                    id="alimento-categoria"
                    className="ed-field-input"
                    style={{ backgroundColor: 'var(--ed-surface)' }}
                    value={categoriaAlimento}
                    onChange={e => setCategoriaAlimento(e.target.value)}
                  >
                    <option value="">Selecione uma categoria...</option>
                    {CATEGORIAS_ALIMENTO.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="alimento-unidade">Unidade</label>
                  <input
                    id="alimento-unidade"
                    className="ed-field-input"
                    style={{ backgroundColor: 'var(--ed-surface)' }}
                    value={unidadeAlimento}
                    onChange={e => setUnidadeAlimento(e.target.value)}
                    placeholder="kg, L, un..."
                    maxLength={20}
                  />
                </div>
                <div>
                  <button type="submit" className="ed-btn-primary" disabled={salvandoAlimento}>
                    {salvandoAlimento ? <span className="spinner" /> : <><Plus size={16} /> Cadastrar</>}
                  </button>
                </div>
              </form>
            </section>
          )}

          {alimentosView === 'tabela' ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>
                      <button
                        type="button"
                        className="ed-th-sort"
                        onClick={() => setAlimentosSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))}
                      >
                        Nome
                        {alimentosSortDir === 'asc' ? <ArrowDownAZ size={14} /> : <ArrowUpAZ size={14} />}
                      </button>
                    </th>
                    <th>Categoria</th>
                    <th>Unidade</th>
                    {isEstoquista && <th style={{ width: '110px' }}>Ações</th>}
                  </tr>
                </thead>
                <tbody>
                  {alimentosOrdenados.length === 0 ? (
                    <tr>
                      <td colSpan={isEstoquista ? 5 : 4} className="empty-state">
                        Nenhum alimento encontrado.
                      </td>
                    </tr>
                  ) : (
                    alimentosOrdenados.map(a => (
                      <tr key={a.id}>
                        <td>#{a.id}</td>
                        <td><strong>{a.nome}</strong></td>
                        <td>
                          <span className={`ed-chip ${a.categoria ? 'ed-chip-accent' : ''}`}>
                            {a.categoria || 'Sem categoria'}
                          </span>
                        </td>
                        <td>{a.unidade}</td>
                        {isEstoquista && (
                          <td>
                            <div className="row-actions" style={{ gap: '0.25rem' }}>
                              <button
                                type="button"
                                className="ed-icon-btn has-semi-tooltip"
                                onClick={() => abrirEditarAlimento(a)}
                                aria-label={`Editar ${a.nome}`}
                                data-tooltip="Editar alimento"
                              >
                                <Pencil size={15} strokeWidth={1.8} />
                              </button>
                              <button
                                type="button"
                                className="ed-icon-btn ed-icon-btn-danger has-semi-tooltip"
                                onClick={() => handleExcluirAlimento(a)}
                                aria-label={`Apagar ${a.nome}`}
                                data-tooltip="Apagar alimento"
                              >
                                <Trash2 size={15} strokeWidth={1.8} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : alimentosPorCategoria.length === 0 ? (
            <div className="ed-panel-card empty-state">Nenhum alimento encontrado.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {alimentosPorCategoria.map(([categoria, lista]) => (
                <article key={categoria} className="ed-group-card">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="ed-field-label">Categoria</p>
                      <h3
                        className="text-xl font-semibold tracking-[-0.02em] mt-0.5"
                        style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}
                      >
                        {categoria}
                      </h3>
                    </div>
                    <span className="ed-chip ed-chip-accent">
                      {lista.length} {lista.length === 1 ? 'item' : 'itens'}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {lista.map(a => (
                      <div key={a.id} className="ed-group-row">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate" style={{ color: 'var(--ed-ink)' }}>
                            {a.nome}
                          </p>
                          <p className="text-xs mt-0.5" style={{ color: 'var(--ed-muted)' }}>
                            #{a.id} · Unidade: {a.unidade}
                          </p>
                        </div>
                        {isEstoquista && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              className="ed-icon-btn has-semi-tooltip"
                              onClick={() => abrirEditarAlimento(a)}
                              aria-label={`Editar ${a.nome}`}
                              data-tooltip="Editar alimento"
                            >
                              <Pencil size={15} strokeWidth={1.8} />
                            </button>
                            <button
                              type="button"
                              className="ed-icon-btn ed-icon-btn-danger has-semi-tooltip"
                              onClick={() => handleExcluirAlimento(a)}
                              aria-label={`Apagar ${a.nome}`}
                              data-tooltip="Apagar alimento"
                            >
                              <Trash2 size={15} strokeWidth={1.8} />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'entrada' && isEstoquista ? (
        <section className="ed-panel-card">
          <p className="ed-field-label" style={{ marginBottom: '0.3rem' }}>
            Movimentação de entrada
          </p>
          <h2 className="section-title" style={{ marginBottom: '1.25rem' }}>
            Nova Nota de Entrada
          </h2>

          <form onSubmit={handleRegistrarEntrada} className="form-stack" style={{ gap: '1.25rem' }}>
            <div className="ed-field" style={{ maxWidth: '240px' }}>
              <label className="ed-field-label" htmlFor="dataEntrada">Data da entrada</label>
              <input
                id="dataEntrada"
                type="date"
                className="ed-field-input"
                value={dataEntrada}
                onChange={e => setDataEntrada(e.target.value)}
                required
              />
            </div>

            {itensEntrada.map((item, idx) => (
              <div
                key={idx}
                className="ed-nested-card p-5"
              >
                <div
                  className="row-actions"
                  style={{ justifyContent: 'space-between', marginBottom: '1rem' }}
                >
                  <div>
                    <span className="ed-field-label">Lote de entrada</span>
                    <h3
                      className="text-lg font-semibold tracking-[-0.02em]"
                      style={{ fontFamily: 'var(--font-display)', color: 'var(--ed-ink)' }}
                    >
                      Item #{idx + 1}
                    </h3>
                  </div>

                  <div className="row-actions" style={{ gap: '0.5rem' }}>
                    <div className="ed-segmented">
                      <button
                        type="button"
                        className={`ed-segmented-btn ${item.modo === 'existente' ? 'active' : ''}`}
                        onClick={() =>
                          setItensEntrada(prev =>
                            prev.map((p, i) => (i === idx ? { ...p, modo: 'existente' } : p))
                          )
                        }
                      >
                        Alimento existente
                      </button>
                      <button
                        type="button"
                        className={`ed-segmented-btn ${item.modo === 'novo' ? 'active' : ''}`}
                        onClick={() =>
                          setItensEntrada(prev =>
                            prev.map((p, i) => (i === idx ? { ...p, modo: 'novo' } : p))
                          )
                        }
                      >
                        Cadastrar novo na hora
                      </button>
                    </div>

                    {itensEntrada.length > 1 && (
                      <button
                        type="button"
                        className="ed-icon-btn ed-icon-btn-danger has-semi-tooltip"
                        onClick={() => setItensEntrada(prev => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remover item #${idx + 1}`}
                        data-tooltip="Remover item"
                      >
                        <Trash2 size={15} strokeWidth={1.8} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="form-grid-2">
                  {item.modo === 'existente' ? (
                    <div className="ed-field">
                      <label className="ed-field-label">Alimento</label>
                      <select
                        className="ed-field-input"
                        value={item.alimentoId}
                        onChange={e =>
                          setItensEntrada(prev =>
                            prev.map((p, i) => (i === idx ? { ...p, alimentoId: e.target.value } : p))
                          )
                        }
                        required
                      >
                        <option value="">Selecione...</option>
                        {alimentos.map(a => (
                          <option key={a.id} value={a.id}>
                            {a.nome} ({a.unidade})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <>
                      <div className="ed-field">
                        <label className="ed-field-label">Nome do novo alimento</label>
                        <input
                          className="ed-field-input"
                          value={item.novoNome}
                          onChange={e =>
                            setItensEntrada(prev =>
                              prev.map((p, i) => (i === idx ? { ...p, novoNome: e.target.value } : p))
                            )
                          }
                          placeholder="Ex.: Feijão carioca"
                          required
                        />
                      </div>
                      <div className="ed-field">
                        <label className="ed-field-label">Categoria</label>
                        <select
                          className="ed-field-input"
                          value={item.novaCategoria}
                          onChange={e =>
                            setItensEntrada(prev =>
                              prev.map((p, i) =>
                                i === idx ? { ...p, novaCategoria: e.target.value } : p
                              )
                            )
                          }
                        >
                          <option value="">Selecione uma categoria...</option>
                          {CATEGORIAS_ALIMENTO.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>
                      <div className="ed-field">
                        <label className="ed-field-label">Unidade</label>
                        <input
                          className="ed-field-input"
                          value={item.novaUnidade}
                          onChange={e =>
                            setItensEntrada(prev =>
                              prev.map((p, i) =>
                                i === idx ? { ...p, novaUnidade: e.target.value } : p
                              )
                            )
                          }
                          placeholder="kg"
                          required
                        />
                      </div>
                    </>
                  )}

                  <div className="ed-field">
                    <label className="ed-field-label">Quantidade</label>
                    <input
                      type="number"
                      step="0.001"
                      min="0.001"
                      className="ed-field-input"
                      value={item.quantidade}
                      onChange={e =>
                        setItensEntrada(prev =>
                          prev.map((p, i) => (i === idx ? { ...p, quantidade: e.target.value } : p))
                        )
                      }
                      placeholder="Ex.: 50"
                      required
                    />
                  </div>

                  <div className="ed-field">
                    <label className="ed-field-label">Lote</label>
                    <input
                      className="ed-field-input"
                      value={item.lote}
                      onChange={e =>
                        setItensEntrada(prev =>
                          prev.map((p, i) => (i === idx ? { ...p, lote: e.target.value } : p))
                        )
                      }
                      placeholder="Ex.: L001"
                      required
                    />
                  </div>

                  <div className="ed-field">
                    <label className="ed-field-label">Validade</label>
                    <input
                      type="date"
                      className="ed-field-input"
                      value={item.validade}
                      onChange={e =>
                        setItensEntrada(prev =>
                          prev.map((p, i) => (i === idx ? { ...p, validade: e.target.value } : p))
                        )
                      }
                      required
                    />
                  </div>
                </div>
              </div>
            ))}

            <div className="row-actions" style={{ justifyContent: 'space-between', paddingTop: '0.25rem' }}>
              <button
                type="button"
                className="ed-action-btn"
                style={{ height: '44px' }}
                onClick={() => setItensEntrada(prev => [...prev, emptyItem()])}
              >
                <Plus size={16} /> Adicionar outro item
              </button>

              <button type="submit" className="ed-btn-primary" disabled={salvandoEntrada}>
                {salvandoEntrada ? (
                  <span className="spinner" />
                ) : (
                  <>
                    <Package size={16} /> Registrar Nota de Entrada
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <AnimatePresence>
        {editandoAlimento && (
          <motion.div
            key="modal-editar-alimento-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="ed-modal-backdrop"
            onClick={e => {
              if (e.target === e.currentTarget) setEditandoAlimento(null)
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-editar-alimento-titulo"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="ed-modal-panel"
            >
              <div className="ed-modal-header">
                <div>
                  <p className="ed-modal-kicker">Cadastro de alimentos</p>
                  <h3 id="modal-editar-alimento-titulo" className="ed-modal-title">
                    Editar Alimento #{editandoAlimento.id}
                  </h3>
                </div>
                <button
                  type="button"
                  className="ed-modal-close"
                  onClick={() => setEditandoAlimento(null)}
                  aria-label="Fechar modal"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              {erroEditAlimento && (
                <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                  <AlertCircle size={17} className="alert-icon" />
                  <span>{erroEditAlimento}</span>
                </div>
              )}

              <form onSubmit={handleSalvarEdicaoAlimento} className="form-stack">
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="edit-alimento-nome">
                    Nome do alimento
                  </label>
                  <input
                    id="edit-alimento-nome"
                    className="ed-field-input"
                    value={editNomeAlimento}
                    onChange={e => setEditNomeAlimento(e.target.value)}
                    required
                    maxLength={100}
                  />
                </div>

                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="edit-alimento-categoria">
                    Categoria
                  </label>
                  <select
                    id="edit-alimento-categoria"
                    className="ed-field-input"
                    value={editCategoriaAlimento}
                    onChange={e => setEditCategoriaAlimento(e.target.value)}
                  >
                    <option value="">Sem categoria</option>
                    {CATEGORIAS_ALIMENTO.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="edit-alimento-unidade">
                    Unidade
                  </label>
                  <input
                    id="edit-alimento-unidade"
                    className="ed-field-input"
                    value={editUnidadeAlimento}
                    onChange={e => setEditUnidadeAlimento(e.target.value)}
                    required
                    maxLength={20}
                  />
                  <span className="ed-field-hint">
                    A unidade só pode ser alterada se o alimento ainda não estiver em uso no estoque, em fichas técnicas ou em retiradas.
                  </span>
                </div>

                <div className="ed-modal-footer">
                  <button
                    type="button"
                    className="ed-btn-ghost"
                    onClick={() => setEditandoAlimento(null)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="ed-btn-primary" disabled={salvandoEditAlimento}>
                    {salvandoEditAlimento ? <span className="spinner" /> : 'Salvar Alterações'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {toast && (
        <div className="toast">
          <CheckCircle2 size={18} />
          <span>{toast}</span>
        </div>
      )}
    </AppLayout>
  )
}
