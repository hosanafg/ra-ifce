import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  KeyRound,
  Lock,
  Plus,
  Trash2,
  UserX,
  X,
} from 'lucide-react'
import AppLayout from '../components/AppLayout'
import { useAuth } from '../contexts/AuthContext'
import {
  alterarSenhaApi,
  atualizarUsuarioApi,
  criarUsuarioApi,
  desativarUsuarioApi,
  excluirUsuarioApi,
  listarUsuariosApi,
  tokenSuporteApi,
} from '../services/api'
import type { Papel, UsuarioResponse } from '../types'
import { formatCpf, isValidCpf, maskCpfOrLogin, onlyDigits } from '../utils/cpf'

export default function AdminUsersPage() {
  const { impersonate, user: usuarioLogado } = useAuth()
  const navigate = useNavigate()
  const shouldReduceMotion = useReducedMotion() ?? false
  const isAdmin = usuarioLogado?.papel === 'ADMIN'

  const [usuarios, setUsuarios] = useState<UsuarioResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [toast, setToast] = useState('')

  // Modal Criar
  const [modalCriar, setModalCriar] = useState(false)
  const [novoNome, setNovoNome] = useState('')
  const [novoLogin, setNovoLogin] = useState('')
  const [novoPapel, setNovoPapel] = useState<Papel>('ESTOQUISTA')

  // Modal Editar
  const [editando, setEditando] = useState<UsuarioResponse | null>(null)
  const [editNome, setEditNome] = useState('')
  const [editPapel, setEditPapel] = useState<Papel>('ESTOQUISTA')
  const [editAtivo, setEditAtivo] = useState(true)
  const [editNovaSenha, setEditNovaSenha] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Modal Alterar Própria Senha (demais usuários)
  const [modalSenha, setModalSenha] = useState(false)
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenhaPropria, setNovaSenhaPropria] = useState('')
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState('')
  const [erroSenha, setErroSenha] = useState('')

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }

  async function carregar() {
    setLoading(true)
    setErro('')
    try {
      setUsuarios(await listarUsuariosApi())
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao listar usuários')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  useEffect(() => {
    if (!modalCriar && !editando && !modalSenha) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setModalCriar(false)
        setEditando(null)
        setModalSenha(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [modalCriar, editando, modalSenha])

  async function handleCriar(e: React.FormEvent) {
    e.preventDefault()
    const cpfDigits = onlyDigits(novoLogin)
    if (!isValidCpf(cpfDigits)) {
      setErro('CPF inválido. Informe um CPF válido com 11 dígitos.')
      return
    }
    setSalvando(true)
    setErro('')
    try {
      await criarUsuarioApi({
        nome: novoNome.trim(),
        login: cpfDigits,
        papel: novoPapel,
      })
      setModalCriar(false)
      setNovoNome('')
      setNovoLogin('')
      await carregar()
      showToast('Usuário criado! A senha inicial é o próprio CPF (somente números).')
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao criar usuário')
    } finally {
      setSalvando(false)
    }
  }

  function abrirEdicao(u: UsuarioResponse) {
    setEditando(u)
    setEditNome(u.nome)
    setEditPapel(u.papel)
    setEditAtivo(u.ativo)
    setEditNovaSenha('')
  }

  const editandoPropriaConta = Boolean(editando && usuarioLogado && editando.id === usuarioLogado.id)

  function abrirModalSenha() {
    setSenhaAtual('')
    setNovaSenhaPropria('')
    setConfirmarNovaSenha('')
    setErroSenha('')
    setModalSenha(true)
  }

  async function handleAlterarSenha(e: React.FormEvent) {
    e.preventDefault()
    setErroSenha('')
    if (novaSenhaPropria.length < 6) {
      setErroSenha('A nova senha deve ter pelo menos 6 caracteres.')
      return
    }
    if (novaSenhaPropria !== confirmarNovaSenha) {
      setErroSenha('A nova senha e a confirmação não coincidem.')
      return
    }
    setSalvando(true)
    try {
      await alterarSenhaApi({
        senhaAtual,
        novaSenha: novaSenhaPropria,
        confirmarSenha: confirmarNovaSenha,
      })
      setModalSenha(false)
      showToast('Senha alterada com sucesso!')
    } catch (err) {
      setErroSenha(err instanceof Error ? err.message : 'Erro ao alterar senha')
    } finally {
      setSalvando(false)
    }
  }

  async function handleEditar(e: React.FormEvent) {
    e.preventDefault()
    if (!editando) return
    setSalvando(true)
    setErro('')
    try {
      await atualizarUsuarioApi(editando.id, {
        nome: editNome.trim(),
        papel: editPapel,
        ativo: editAtivo,
        ...(editandoPropriaConta && editNovaSenha ? { novaSenha: editNovaSenha } : {}),
      })
      setEditando(null)
      await carregar()
      showToast('Usuário atualizado!')
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao atualizar usuário')
    } finally {
      setSalvando(false)
    }
  }

  async function handleDesativar(u: UsuarioResponse) {
    if (!confirm(`Desativar a conta de ${u.nome} (${maskCpfOrLogin(u.login)})?`)) return
    setErro('')
    try {
      await desativarUsuarioApi(u.id)
      await carregar()
      showToast(`Usuário ${maskCpfOrLogin(u.login)} desativado.`)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao desativar usuário')
    }
  }

  async function handleExcluir(u: UsuarioResponse) {
    if (
      !confirm(
        `Apagar permanentemente a conta de ${u.nome} (${maskCpfOrLogin(u.login)})? Esta ação não pode ser desfeita.`
      )
    )
      return
    setErro('')
    try {
      await excluirUsuarioApi(u.id)
      await carregar()
      showToast(`Usuário ${maskCpfOrLogin(u.login)} apagado permanentemente.`)
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao apagar usuário')
    }
  }

  async function handleTokenSuporte(u: UsuarioResponse) {
    setErro('')
    try {
      const tokenResp = await tokenSuporteApi(u.id)
      impersonate(tokenResp)
      navigate('/painel')
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao gerar token de suporte')
    }
  }

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isAdmin ? 'Administração de Usuários' : 'Usuários'}</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Gerencie contas, perfis de acesso e tokens de suporte'
              : 'Visualize os usuários cadastrados e altere sua senha de acesso'}
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={() => setModalCriar(true)}>
            <Plus size={17} /> Novo Usuário
          </button>
        )}
      </div>

      {erro && (
        <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={17} className="alert-icon" />
          <span>{erro}</span>
        </div>
      )}

      {loading ? (
        <div className="card empty-state">Carregando usuários...</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nome</th>
                <th>CPF / Login</th>
                <th>Perfil</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map(u => (
                <tr key={u.id}>
                  <td>#{u.id}</td>
                  <td><strong>{u.nome}</strong></td>
                  <td>{maskCpfOrLogin(u.login)}</td>
                  <td><span className="badge">{u.papel}</span></td>
                  <td>
                    <span className={`badge ${u.ativo ? '' : 'badge-error'}`}>
                      {u.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      {isAdmin ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => abrirEdicao(u)}
                          >
                            <Edit3 size={14} /> Editar
                          </button>
                          {u.ativo && u.papel !== 'ADMIN' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm has-semi-tooltip has-semi-tooltip-center"
                                onClick={() => handleTokenSuporte(u)}
                                data-tooltip="Entrar como esta conta"
                              >
                                <KeyRound size={14} /> Suporte
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => handleDesativar(u)}
                              >
                                <UserX size={14} /> Desativar
                              </button>
                            </>
                          )}
                          {u.papel !== 'ADMIN' && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleExcluir(u)}
                            >
                              <Trash2 size={14} /> Apagar
                            </button>
                          )}
                        </>
                      ) : u.id === usuarioLogado?.id ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={abrirModalSenha}
                        >
                          <Lock size={14} /> Alterar Senha
                        </button>
                      ) : (
                        <span style={{ color: 'var(--ed-faint)' }}>—</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AnimatePresence>
        {modalCriar && (
          <motion.div
            key="modal-criar-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="ed-modal-backdrop"
            onClick={e => {
              if (e.target === e.currentTarget) setModalCriar(false)
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-criar-usuario-titulo"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="ed-modal-panel"
            >
              <div className="ed-modal-header">
                <div>
                  <p className="ed-modal-kicker">Administração de usuários</p>
                  <h3 id="modal-criar-usuario-titulo" className="ed-modal-title">
                    Criar Usuário
                  </h3>
                </div>
                <button
                  type="button"
                  className="ed-modal-close"
                  onClick={() => setModalCriar(false)}
                  aria-label="Fechar modal"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleCriar} className="form-stack">
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="criar-nome">
                    Nome
                  </label>
                  <input
                    id="criar-nome"
                    className="ed-field-input"
                    value={novoNome}
                    onChange={e => setNovoNome(e.target.value)}
                    required
                    maxLength={100}
                  />
                </div>
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="criar-cpf">
                    CPF (usuário de acesso)
                  </label>
                  <input
                    id="criar-cpf"
                    className="ed-field-input"
                    value={novoLogin}
                    onChange={e => setNovoLogin(formatCpf(e.target.value))}
                    placeholder="000.000.000-00"
                    required
                    maxLength={14}
                    inputMode="numeric"
                  />
                  <span className="ed-field-hint">
                    A senha inicial será o próprio CPF (somente números). No primeiro acesso, o usuário será obrigado a definir uma nova senha.
                  </span>
                </div>
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="criar-papel">
                    Perfil
                  </label>
                  <select
                    id="criar-papel"
                    className="ed-field-input"
                    value={novoPapel}
                    onChange={e => setNovoPapel(e.target.value as Papel)}
                  >
                    <option value="ESTOQUISTA">Estoquista</option>
                    <option value="NUTRICIONISTA">Nutricionista</option>
                  </select>
                </div>
                <div className="ed-modal-footer">
                  <button
                    type="button"
                    className="ed-btn-ghost"
                    onClick={() => setModalCriar(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="ed-btn-primary" disabled={salvando}>
                    {salvando ? <span className="spinner" /> : 'Criar'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editando && (
          <motion.div
            key="modal-editar-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="ed-modal-backdrop"
            onClick={e => {
              if (e.target === e.currentTarget) setEditando(null)
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-editar-usuario-titulo"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="ed-modal-panel"
            >
              <div className="ed-modal-header">
                <div>
                  <p className="ed-modal-kicker">Editar conta</p>
                  <h3 id="modal-editar-usuario-titulo" className="ed-modal-title">
                    Editar: {maskCpfOrLogin(editando.login)}
                  </h3>
                </div>
                <button
                  type="button"
                  className="ed-modal-close"
                  onClick={() => setEditando(null)}
                  aria-label="Fechar modal"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleEditar} className="form-stack">
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="editar-nome">
                    Nome
                  </label>
                  <input
                    id="editar-nome"
                    className="ed-field-input"
                    value={editNome}
                    onChange={e => setEditNome(e.target.value)}
                    required
                    maxLength={100}
                  />
                </div>
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="editar-papel">
                    Perfil
                  </label>
                  {editando.papel === 'ADMIN' ? (
                    <input
                      id="editar-papel"
                      className="ed-field-input"
                      value="Administrador (único)"
                      disabled
                    />
                  ) : (
                    <select
                      id="editar-papel"
                      className="ed-field-input"
                      value={editPapel}
                      onChange={e => setEditPapel(e.target.value as Papel)}
                    >
                      <option value="ESTOQUISTA">Estoquista</option>
                      <option value="NUTRICIONISTA">Nutricionista</option>
                    </select>
                  )}
                </div>
                {editandoPropriaConta && (
                  <div className="ed-field">
                    <label className="ed-field-label" htmlFor="editar-nova-senha">
                      Nova senha (opcional)
                    </label>
                    <input
                      id="editar-nova-senha"
                      type="password"
                      className="ed-field-input"
                      value={editNovaSenha}
                      onChange={e => setEditNovaSenha(e.target.value)}
                      placeholder="Deixe em branco para manter"
                      minLength={6}
                      maxLength={100}
                    />
                  </div>
                )}
                {editando.papel !== 'ADMIN' && (
                  <label className="ed-check-row">
                    <input
                      type="checkbox"
                      checked={editAtivo}
                      onChange={e => setEditAtivo(e.target.checked)}
                    />
                    <span className="ed-check-label">Conta ativa</span>
                  </label>
                )}

                <div className="ed-modal-footer">
                  <button
                    type="button"
                    className="ed-btn-ghost"
                    onClick={() => setEditando(null)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="ed-btn-primary" disabled={salvando}>
                    {salvando ? <span className="spinner" /> : 'Salvar Alterações'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {modalSenha && (
          <motion.div
            key="modal-senha-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="ed-modal-backdrop"
            onClick={e => {
              if (e.target === e.currentTarget) setModalSenha(false)
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-alterar-senha-titulo"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="ed-modal-panel"
            >
              <div className="ed-modal-header">
                <div>
                  <p className="ed-modal-kicker">Segurança da conta</p>
                  <h3 id="modal-alterar-senha-titulo" className="ed-modal-title">
                    Alterar Senha
                  </h3>
                </div>
                <button
                  type="button"
                  className="ed-modal-close"
                  onClick={() => setModalSenha(false)}
                  aria-label="Fechar modal"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleAlterarSenha} className="form-stack">
                {erroSenha && (
                  <div className="alert alert-error">
                    <AlertCircle size={17} className="alert-icon" />
                    <span>{erroSenha}</span>
                  </div>
                )}
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="senha-atual">
                    Senha atual
                  </label>
                  <input
                    id="senha-atual"
                    type="password"
                    className="ed-field-input"
                    value={senhaAtual}
                    onChange={e => setSenhaAtual(e.target.value)}
                    required
                    autoComplete="current-password"
                  />
                </div>
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="nova-senha-propria">
                    Nova senha
                  </label>
                  <input
                    id="nova-senha-propria"
                    type="password"
                    className="ed-field-input"
                    value={novaSenhaPropria}
                    onChange={e => setNovaSenhaPropria(e.target.value)}
                    placeholder="Mínimo de 6 caracteres"
                    required
                    minLength={6}
                    maxLength={100}
                    autoComplete="new-password"
                  />
                </div>
                <div className="ed-field">
                  <label className="ed-field-label" htmlFor="confirmar-nova-senha">
                    Confirmar nova senha
                  </label>
                  <input
                    id="confirmar-nova-senha"
                    type="password"
                    className="ed-field-input"
                    value={confirmarNovaSenha}
                    onChange={e => setConfirmarNovaSenha(e.target.value)}
                    required
                    minLength={6}
                    maxLength={100}
                    autoComplete="new-password"
                  />
                </div>
                <div className="ed-modal-footer">
                  <button
                    type="button"
                    className="ed-btn-ghost"
                    onClick={() => setModalSenha(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="ed-btn-primary" disabled={salvando}>
                    {salvando ? <span className="spinner" /> : 'Salvar Nova Senha'}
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
