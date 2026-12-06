import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import AppLayout from '../components/AppLayout'
import { useAuth } from '../contexts/AuthContext'
import {
  atualizarPratoApi,
  criarPratoApi,
  disponibilidadePratoApi,
  listarAlimentosApi,
  listarPratosApi,
  pratosDisponiveisApi,
} from '../services/api'
import type { AlimentoResponse, DisponibilidadeResponse, PratoResponse } from '../types'

interface IngredienteForm {
  alimentoId: string
  quantidadePorKg: string
}

interface DetalheCheck {
  res: DisponibilidadeResponse
  modo: 'porcoes' | 'peso'
  valor: number
  pesoEquivalenteKg: number | null
}

const CATEGORIAS_SUGERIDAS = [
  'Prato Principal',
  'Acompanhamento',
  'Guarnição',
  'Salada',
  'Sopa / Caldo',
  'Sobremesa',
  'Bebida',
  'Lanche',
]

export default function PratosPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const shouldReduceMotion = useReducedMotion() ?? false
  const isNutri = user?.papel === 'NUTRICIONISTA' || user?.papel === 'ADMIN'

  const [pratos, setPratos] = useState<PratoResponse[]>([])
  const [alimentos, setAlimentos] = useState<AlimentoResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [toast, setToast] = useState('')
  const [busca, setBusca] = useState('')
  const [categoriaFiltro, setCategoriaFiltro] = useState('')

  // Simulação de disponibilidade (porções por padrão, com opção de peso em kg)
  const [modoSimulacao, setModoSimulacao] = useState<'porcoes' | 'peso'>('porcoes')
  const [porcoesSimulacao, setPorcoesSimulacao] = useState('40')
  const [pesoSimulacao, setPesoSimulacao] = useState('10')
  const [somenteDisponiveis, setSomenteDisponiveis] = useState(false)
  const [disponiveisIds, setDisponiveisIds] = useState<Set<number> | null>(null)
  const [detalheDisp, setDetalheDisp] = useState<Record<number, DetalheCheck>>({})

  // Modal Criar / Editar Prato
  const [modalAberto, setModalAberto] = useState(false)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [nome, setNome] = useState('')
  const [categoria, setCategoria] = useState('')
  const [modoPreparo, setModoPreparo] = useState('')
  const [tempoPreparoMinutos, setTempoPreparoMinutos] = useState('')
  const [rendimentoPorcoes, setRendimentoPorcoes] = useState('')
  const [ingredientes, setIngredientes] = useState<IngredienteForm[]>([
    { alimentoId: '', quantidadePorKg: '' },
  ])
  const [erroModal, setErroModal] = useState('')
  const [salvando, setSalvando] = useState(false)

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }

  async function carregar() {
    setLoading(true)
    setErro('')
    try {
      const [p, a] = await Promise.all([listarPratosApi(), listarAlimentosApi()])
      setPratos(p)
      setAlimentos(a)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao carregar pratos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  useEffect(() => {
    if (searchParams.get('novo') === 'true' && isNutri) {
      abrirModalNovo()
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, isNutri, setSearchParams])

  useEffect(() => {
    if (!modalAberto) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setModalAberto(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [modalAberto])

  const categoriasDisponiveis = useMemo(() => {
    const set = new Set<string>()
    pratos.forEach(p => {
      if (p.categoria) set.add(p.categoria)
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [pratos])

  function abrirModalNovo() {
    setEditandoId(null)
    setNome('')
    setCategoria('')
    setModoPreparo('')
    setTempoPreparoMinutos('')
    setRendimentoPorcoes('')
    setIngredientes([{ alimentoId: '', quantidadePorKg: '' }])
    setErroModal('')
    setModalAberto(true)
  }

  function abrirModalEditar(prato: PratoResponse) {
    setEditandoId(prato.id)
    setNome(prato.nome)
    setCategoria(prato.categoria ?? '')
    setModoPreparo(prato.receita?.modoPreparo ?? '')
    setTempoPreparoMinutos(
      prato.receita?.tempoPreparoMinutos != null ? String(prato.receita.tempoPreparoMinutos) : ''
    )
    setRendimentoPorcoes(
      prato.receita?.rendimentoPorcoes != null ? String(prato.receita.rendimentoPorcoes) : ''
    )
    setIngredientes(
      prato.fichaTecnica.length > 0
        ? prato.fichaTecnica.map(ing => ({
            alimentoId: String(ing.alimentoId),
            quantidadePorKg: String(ing.quantidadePorKg),
          }))
        : [{ alimentoId: '', quantidadePorKg: '' }]
    )
    setErroModal('')
    setModalAberto(true)
  }

  async function handleSimularDisponiveis() {
    if (!isNutri) return
    setErro('')
    try {
      const params =
        modoSimulacao === 'porcoes'
          ? { porcoes: Math.max(1, Math.floor(Number(porcoesSimulacao) || 1)) }
          : { pesoKg: Number(pesoSimulacao) || 1 }
      const list = await pratosDisponiveisApi(params)
      setDisponiveisIds(new Set(list.map(p => p.id)))
      setSomenteDisponiveis(true)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao verificar pratos disponíveis')
    }
  }

  async function handleChecarPrato(prato: PratoResponse) {
    setErro('')
    try {
      if (modoSimulacao === 'porcoes') {
        const porcoes = Math.max(1, Math.floor(Number(porcoesSimulacao) || 1))
        const res = await disponibilidadePratoApi(prato.id, { porcoes })
        const rend = prato.receita?.rendimentoPorcoes
        const pesoEq = rend && rend > 0 ? porcoes / rend : null
        setDetalheDisp(prev => ({
          ...prev,
          [prato.id]: { res, modo: 'porcoes', valor: porcoes, pesoEquivalenteKg: pesoEq },
        }))
      } else {
        const peso = Number(pesoSimulacao) || 1
        const res = await disponibilidadePratoApi(prato.id, { pesoKg: peso })
        setDetalheDisp(prev => ({
          ...prev,
          [prato.id]: { res, modo: 'peso', valor: peso, pesoEquivalenteKg: peso },
        }))
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao verificar disponibilidade')
    }
  }

  async function handleSalvarPrato(e: React.FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErroModal('')
    try {
      const payload = {
        nome: nome.trim(),
        categoria: categoria.trim() || null,
        fichaTecnica: ingredientes.map(i => ({
          alimentoId: Number(i.alimentoId),
          quantidadePorKg: Number(i.quantidadePorKg),
        })),
        receita: {
          modoPreparo: modoPreparo.trim(),
          tempoPreparoMinutos: tempoPreparoMinutos ? Number(tempoPreparoMinutos) : null,
          rendimentoPorcoes: rendimentoPorcoes ? Number(rendimentoPorcoes) : null,
        },
      }
      if (editandoId != null) {
        await atualizarPratoApi(editandoId, payload)
      } else {
        await criarPratoApi(payload)
      }
      setModalAberto(false)
      setDetalheDisp({})
      await carregar()
      showToast(editandoId != null ? 'Prato e ficha técnica atualizados!' : 'Prato criado com sucesso!')
    } catch (err) {
      setErroModal(err instanceof Error ? err.message : 'Erro ao salvar prato')
    } finally {
      setSalvando(false)
    }
  }

  const filtrados = pratos.filter(p => {
    const matchBusca =
      p.nome.toLowerCase().includes(busca.toLowerCase()) ||
      (p.categoria ?? '').toLowerCase().includes(busca.toLowerCase())
    const matchCat = !categoriaFiltro || p.categoria === categoriaFiltro
    const matchDisp = !somenteDisponiveis || !disponiveisIds || disponiveisIds.has(p.id)
    return matchBusca && matchCat && matchDisp
  })

  const rendimentoNum = Number(rendimentoPorcoes)
  const gramasPorPorcaoPreview =
    rendimentoNum > 0 && Number.isFinite(rendimentoNum) ? Math.round(1000 / rendimentoNum) : null

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <p className="ed-panel-kicker">
            <span aria-hidden="true" className="ed-panel-kicker-line" />
            Cardápio &amp; Receitas
          </p>
          <h1 className="page-title">Pratos &amp; Fichas Técnicas</h1>
          <p className="page-subtitle">
            Receitas com categoria, ficha técnica padronizada por 1 kg e simulação por porções ou peso
          </p>
        </div>
        {isNutri && (
          <button type="button" className="ed-btn-primary" onClick={abrirModalNovo}>
            <Plus size={17} /> Novo Prato
          </button>
        )}
      </div>

      {erro && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={17} className="alert-icon" />
          <span>{erro}</span>
        </div>
      )}

      <section className="ed-panel-card" style={{ marginBottom: '1.5rem' }}>
        <div className="row-actions" style={{ justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem' }}>
          <div className="row-actions" style={{ flex: '1 1 320px', alignItems: 'flex-end', gap: '0.85rem' }}>
            <div className="ed-field" style={{ flex: '1 1 200px', maxWidth: '300px' }}>
              <label className="ed-field-label" htmlFor="busca-prato">Buscar prato</label>
              <div className="field-input-wrap">
                <span className="field-input-icon"><Search size={16} /></span>
                <input
                  id="busca-prato"
                  className="ed-field-input has-icon-left"
                  style={{ backgroundColor: 'var(--ed-surface)', paddingLeft: '2.5rem' }}
                  placeholder="Nome ou categoria..."
                  value={busca}
                  onChange={e => setBusca(e.target.value)}
                />
              </div>
            </div>

            <div className="ed-field" style={{ minWidth: '195px' }}>
              <label className="ed-field-label" htmlFor="filtro-categoria">Categoria</label>
              <select
                id="filtro-categoria"
                className="ed-field-input"
                style={{ backgroundColor: 'var(--ed-surface)' }}
                value={categoriaFiltro}
                onChange={e => setCategoriaFiltro(e.target.value)}
              >
                <option value="">Todas as categorias</option>
                {categoriasDisponiveis.map(cat => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isNutri && (
            <div className="form-stack" style={{ gap: '0.5rem' }}>
              <div className="row-actions" style={{ alignItems: 'center', gap: '0.55rem' }}>
                <span className="ed-field-label">Simular estoque por:</span>
                <div className="ed-segmented">
                  <button
                    type="button"
                    className={`ed-segmented-btn ${modoSimulacao === 'porcoes' ? 'active' : ''}`}
                    onClick={() => {
                      setModoSimulacao('porcoes')
                      setSomenteDisponiveis(false)
                    }}
                  >
                    Porções
                  </button>
                  <button
                    type="button"
                    className={`ed-segmented-btn ${modoSimulacao === 'peso' ? 'active' : ''}`}
                    onClick={() => {
                      setModoSimulacao('peso')
                      setSomenteDisponiveis(false)
                    }}
                  >
                    Peso (kg)
                  </button>
                </div>

                {modoSimulacao === 'porcoes' ? (
                  <input
                    id="porcoes-sim"
                    type="number"
                    min="1"
                    step="1"
                    className="ed-field-input"
                    style={{ width: '92px', backgroundColor: 'var(--ed-surface)' }}
                    value={porcoesSimulacao}
                    onChange={e => setPorcoesSimulacao(e.target.value)}
                    aria-label="Quantidade de porções para simulação"
                  />
                ) : (
                  <input
                    id="peso-sim"
                    type="number"
                    min="0.1"
                    step="0.5"
                    className="ed-field-input"
                    style={{ width: '92px', backgroundColor: 'var(--ed-surface)' }}
                    value={pesoSimulacao}
                    onChange={e => setPesoSimulacao(e.target.value)}
                    aria-label="Peso em kg para simulação"
                  />
                )}

                <button
                  type="button"
                  className="ed-action-btn"
                  style={{ height: '44px' }}
                  onClick={handleSimularDisponiveis}
                >
                  Filtrar possíveis
                </button>
                {somenteDisponiveis && (
                  <button
                    type="button"
                    className="ed-btn-ghost"
                    onClick={() => setSomenteDisponiveis(false)}
                  >
                    Mostrar todos
                  </button>
                )}
              </div>
              <span className="ed-field-hint">
                {modoSimulacao === 'porcoes'
                  ? 'Converte porções em kg automaticamente usando o rendimento (porções por 1 kg) de cada prato.'
                  : 'Simula diretamente pelo peso total pronto em kg usando a ficha técnica por 1 kg.'}
              </span>
            </div>
          )}
        </div>
      </section>

      {loading ? (
        <div className="ed-panel-card empty-state">Carregando pratos...</div>
      ) : filtrados.length === 0 ? (
        <div className="ed-panel-card empty-state">Nenhum prato encontrado.</div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtrados.map(prato => {
            const disp = detalheDisp[prato.id]
            const rend = prato.receita?.rendimentoPorcoes
            return (
              <article key={prato.id} className="ed-panel-card">
                <div className="row-actions" style={{ justifyContent: 'space-between', marginBottom: '0.85rem', gap: '1rem' }}>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        className="w-9 h-9 rounded-[10px] inline-flex items-center justify-center shrink-0"
                        style={{ backgroundColor: 'var(--ed-chip-bg)', color: 'var(--ed-ink)' }}
                      >
                        <UtensilsCrossed size={17} strokeWidth={1.8} aria-hidden="true" />
                      </span>
                      <h2
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '1.35rem',
                          fontWeight: 600,
                          letterSpacing: '-0.02em',
                          color: 'var(--ed-ink)',
                        }}
                      >
                        {prato.nome}
                      </h2>
                      {prato.categoria && (
                        <span className="ed-chip ed-chip-accent">
                          <Tag size={11} /> {prato.categoria}
                        </span>
                      )}
                    </div>
                    <div
                      className="row-actions"
                      style={{ marginTop: '0.45rem', color: 'var(--ed-muted)', fontSize: '0.86rem' }}
                    >
                      {prato.receita?.tempoPreparoMinutos && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Clock size={14} /> {prato.receita.tempoPreparoMinutos} min
                        </span>
                      )}
                      {rend ? (
                        <span>
                          · <strong>{rend} porções por 1 kg</strong> (~{Math.round(1000 / rend)} g/porção)
                        </span>
                      ) : (
                        <span className="ed-chip ed-chip-warning">
                          Rendimento por kg não informado
                        </span>
                      )}
                    </div>
                  </div>

                  {isNutri && (
                    <div className="row-actions" style={{ gap: '0.4rem' }}>
                      <button
                        type="button"
                        className="ed-icon-btn"
                        onClick={() => abrirModalEditar(prato)}
                        aria-label={`Editar ${prato.nome}`}
                        title="Editar prato"
                      >
                        <Pencil size={15} strokeWidth={1.8} />
                      </button>
                      <button
                        type="button"
                        className="ed-action-btn"
                        style={{ height: '38px', padding: '0 0.9rem' }}
                        onClick={() => handleChecarPrato(prato)}
                      >
                        {modoSimulacao === 'porcoes'
                          ? `Checar (${porcoesSimulacao || 1} porções)`
                          : `Checar (${pesoSimulacao || 1} kg)`}
                      </button>
                    </div>
                  )}
                </div>

                {disp && (
                  <div
                    className={`alert ${disp.res.possivel ? 'alert-success' : 'alert-warning'}`}
                    style={{ marginBottom: '0.9rem', border: 0 }}
                  >
                    {disp.res.possivel ? (
                      <span>
                        {disp.modo === 'porcoes'
                          ? `Estoque suficiente para produzir ${disp.valor} porções${
                              disp.pesoEquivalenteKg != null
                                ? ` (≈ ${Number(disp.pesoEquivalenteKg.toFixed(3))} kg)`
                                : ''
                            } deste prato.`
                          : `Estoque suficiente para produzir ${disp.valor} kg deste prato.`}
                      </span>
                    ) : (
                      <span>
                        {disp.modo === 'porcoes' && disp.pesoEquivalenteKg != null
                          ? `Para ${disp.valor} porções (≈ ${Number(disp.pesoEquivalenteKg.toFixed(3))} kg) — `
                          : ''}
                        {disp.res.faltas.join('; ')}
                      </span>
                    )}
                  </div>
                )}

                <p style={{ fontSize: '0.9rem', color: 'var(--ed-muted)', marginBottom: '0.95rem', lineHeight: 1.55 }}>
                  <strong style={{ color: 'var(--ed-ink)' }}>Modo de preparo:</strong> {prato.receita?.modoPreparo}
                </p>

                <div className="table-wrap" style={{ backgroundColor: 'var(--ed-surface)' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Ingrediente</th>
                        <th>Qtd. para produzir 1 kg do prato</th>
                      </tr>
                    </thead>
                    <tbody>
                      {prato.fichaTecnica.map(ing => (
                        <tr key={ing.alimentoId}>
                          <td><strong>{ing.alimento}</strong></td>
                          <td>{ing.quantidadePorKg} {ing.unidade}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <AnimatePresence>
        {modalAberto && (
          <motion.div
            key="modal-prato-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="ed-modal-backdrop"
            onClick={e => {
              if (e.target === e.currentTarget) setModalAberto(false)
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-prato-titulo"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="ed-modal-panel"
              style={{ maxWidth: '660px' }}
            >
              <div className="ed-modal-header">
                <div>
                  <p className="ed-modal-kicker">Cardápio &amp; Receitas</p>
                  <h3 id="modal-prato-titulo" className="ed-modal-title">
                    {editandoId != null ? 'Editar Prato & Ficha Técnica' : 'Novo Prato'}
                  </h3>
                </div>
                <button
                  type="button"
                  className="ed-modal-close"
                  onClick={() => setModalAberto(false)}
                  aria-label="Fechar modal"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              {erroModal && (
                <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                  <AlertCircle size={17} className="alert-icon" />
                  <span>{erroModal}</span>
                </div>
              )}

              <form onSubmit={handleSalvarPrato} className="form-stack">
                <div className="form-grid-2">
                  <div className="ed-field">
                    <label className="ed-field-label" htmlFor="prato-nome">Nome do prato</label>
                    <input
                      id="prato-nome"
                      className="ed-field-input"
                      value={nome}
                      onChange={e => setNome(e.target.value)}
                      placeholder="Ex.: Arroz branco"
                      required
                      maxLength={150}
                    />
                  </div>

                  <div className="ed-field">
                    <label className="ed-field-label" htmlFor="prato-categoria">Categoria (tag)</label>
                    <input
                      id="prato-categoria"
                      list="categorias-prato-lista"
                      className="ed-field-input"
                      value={categoria}
                      onChange={e => setCategoria(e.target.value)}
                      placeholder="Ex.: Prato Principal, Salada..."
                      maxLength={60}
                    />
                    <datalist id="categorias-prato-lista">
                      {CATEGORIAS_SUGERIDAS.map(cat => (
                        <option key={cat} value={cat} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="ed-field">
                    <label className="ed-field-label" htmlFor="prato-tempo">Tempo de preparo (min)</label>
                    <input
                      id="prato-tempo"
                      type="number"
                      min="1"
                      className="ed-field-input"
                      value={tempoPreparoMinutos}
                      onChange={e => setTempoPreparoMinutos(e.target.value)}
                      placeholder="30"
                    />
                  </div>
                  <div className="ed-field">
                    <label className="ed-field-label" htmlFor="prato-rendimento">
                      Rendimento (porções por 1 kg) *
                    </label>
                    <input
                      id="prato-rendimento"
                      type="number"
                      min="1"
                      className="ed-field-input"
                      value={rendimentoPorcoes}
                      onChange={e => setRendimentoPorcoes(e.target.value)}
                      placeholder="Ex.: 8"
                      required
                    />
                    <span className="ed-field-hint">
                      {gramasPorPorcaoPreview
                        ? `≈ ${gramasPorPorcaoPreview} g por porção (ex.: 5 kg = ${rendimentoNum * 5} porções)`
                        : 'Informe quantas porções 1 kg deste prato rende.'}
                    </span>
                  </div>
                </div>

                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="prato-preparo">Modo de preparo</label>
                  <textarea
                    id="prato-preparo"
                    className="ed-field-input"
                    style={{ height: 'auto', padding: '0.75rem 0.9rem' }}
                    rows={3}
                    value={modoPreparo}
                    onChange={e => setModoPreparo(e.target.value)}
                    placeholder="Descreva o passo a passo da receita..."
                    required
                  />
                </div>

                <div
                  className="rounded-[12px] p-3.5 flex items-start gap-2.5 text-sm"
                  style={{ backgroundColor: 'var(--ed-warning-tint)', color: 'var(--ed-ink)' }}
                >
                  <Info size={17} className="shrink-0 mt-0.5" />
                  <span>
                    <strong>Base da Ficha Técnica:</strong> informe a quantidade de cada ingrediente necessária para produzir exatamente <strong>1 kg do prato pronto</strong>.
                  </span>
                </div>

                <div>
                  <div className="row-actions" style={{ justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                    <span className="ed-field-label">Ficha Técnica (quantidade por 1 kg do prato)</span>
                    <button
                      type="button"
                      className="ed-action-btn"
                      style={{ height: '36px', padding: '0 0.85rem', fontSize: '0.82rem' }}
                      onClick={() =>
                        setIngredientes(prev => [...prev, { alimentoId: '', quantidadePorKg: '' }])
                      }
                    >
                      <Plus size={14} /> Ingrediente
                    </button>
                  </div>

                  <div className="form-stack" style={{ gap: '0.55rem' }}>
                    {ingredientes.map((ing, idx) => (
                      <div key={idx} className="row-actions" style={{ gap: '0.5rem' }}>
                        <select
                          className="ed-field-input"
                          style={{ flex: 2 }}
                          value={ing.alimentoId}
                          onChange={e =>
                            setIngredientes(prev =>
                              prev.map((p, i) => (i === idx ? { ...p, alimentoId: e.target.value } : p))
                            )
                          }
                          required
                        >
                          <option value="">Selecione o alimento...</option>
                          {alimentos.map(a => (
                            <option key={a.id} value={a.id}>
                              {a.nome} ({a.unidade})
                            </option>
                          ))}
                        </select>

                        <input
                          type="number"
                          step="0.001"
                          min="0.001"
                          className="ed-field-input"
                          style={{ flex: 1 }}
                          placeholder="Qtd p/ 1 kg"
                          value={ing.quantidadePorKg}
                          onChange={e =>
                            setIngredientes(prev =>
                              prev.map((p, i) =>
                                i === idx ? { ...p, quantidadePorKg: e.target.value } : p
                              )
                            )
                          }
                          required
                        />

                        {ingredientes.length > 1 && (
                          <button
                            type="button"
                            className="ed-icon-btn ed-icon-btn-danger"
                            onClick={() => setIngredientes(prev => prev.filter((_, i) => i !== idx))}
                            aria-label="Remover ingrediente"
                            title="Remover ingrediente"
                          >
                            <Trash2 size={15} strokeWidth={1.8} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="ed-modal-footer">
                  <button
                    type="button"
                    className="ed-btn-ghost"
                    onClick={() => setModalAberto(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="ed-btn-primary" disabled={salvando}>
                    {salvando ? <span className="spinner" /> : editandoId != null ? 'Salvar Alterações' : 'Salvar Prato'}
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
