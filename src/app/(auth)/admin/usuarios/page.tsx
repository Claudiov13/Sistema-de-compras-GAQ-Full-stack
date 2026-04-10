'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input, Select } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase'
import { PAPEL_LABELS } from '@/lib/types'
import type { Usuario, PapelUsuario } from '@/lib/types'
import { Plus, Edit2, UserCheck, UserX, Search } from 'lucide-react'

export default function UsuariosAdminPage() {
  const { isAdmin } = useAuth()
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Usuario | null>(null)
  const [formNome, setFormNome] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formPapel, setFormPapel] = useState<PapelUsuario>('REQUISITANTE')
  const [saving, setSaving] = useState(false)

  async function loadUsuarios() {
    const supabase = createClient()
    const { data } = await supabase.from('usuarios').select('*').order('nome_completo')
    if (data) setUsuarios(data as Usuario[])
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadUsuarios() }, [])

  const filteredUsuarios = usuarios.filter(u =>
    u.nome_completo.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  )

  const openNew = () => {
    setEditing(null)
    setFormNome('')
    setFormEmail('')
    setFormPapel('REQUISITANTE')
    setModalOpen(true)
  }

  const openEdit = (u: Usuario) => {
    setEditing(u)
    setFormNome(u.nome_completo)
    setFormEmail(u.email)
    setFormPapel(u.papel)
    setModalOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    const supabase = createClient()

    if (editing) {
      await supabase.from('usuarios').update({
        nome_completo: formNome,
        papel: formPapel,
      }).eq('id', editing.id)
    }

    setModalOpen(false)
    setSaving(false)
    loadUsuarios()
  }

  const toggleAtivo = async (u: Usuario) => {
    const supabase = createClient()
    await supabase.from('usuarios').update({ ativo: !u.ativo }).eq('id', u.id)
    loadUsuarios()
  }

  if (!isAdmin) return null

  return (
    <div>
      <Header title="Gerenciar Usuários" subtitle="Controle de acesso e papéis" />

      <div className="p-8 space-y-6 animate-fade-in">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[250px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400" />
            <input
              type="text"
              placeholder="Buscar por nome ou email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-amber-200 bg-white text-sm text-amber-900 placeholder:text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            />
          </div>
          <Button onClick={openNew}>
            <Plus size={18} />
            Novo Usuário
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-12 text-center text-amber-400">Carregando...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-amber-100 bg-amber-50/40">
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Nome</th>
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Email</th>
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Papel</th>
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Status</th>
                      <th className="text-right px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsuarios.map((u) => (
                      <tr key={u.id} className="border-b border-amber-50 hover:bg-amber-50/40 transition-colors">
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white text-xs font-bold">
                              {u.nome_completo.charAt(0)}
                            </div>
                            <span className="text-sm font-semibold text-amber-900">{u.nome_completo}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3.5 text-sm text-amber-600">{u.email}</td>
                        <td className="px-6 py-3.5">
                          <Badge>{PAPEL_LABELS[u.papel]}</Badge>
                        </td>
                        <td className="px-6 py-3.5">
                          <Badge variant={u.ativo ? 'success' : 'danger'}>
                            {u.ativo ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => openEdit(u)} className="p-2 rounded-lg text-amber-500 hover:bg-amber-50 transition-colors" title="Editar">
                              <Edit2 size={16} />
                            </button>
                            <button onClick={() => toggleAtivo(u)} className="p-2 rounded-lg hover:bg-amber-50 transition-colors" title={u.ativo ? 'Desativar' : 'Ativar'}>
                              {u.ativo ? <UserX size={16} className="text-red-400" /> : <UserCheck size={16} className="text-emerald-500" />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Usuário' : 'Novo Usuário'}>
        <div className="space-y-4">
          <Input
            id="nome"
            label="Nome Completo"
            value={formNome}
            onChange={(e) => setFormNome(e.target.value)}
            required
          />
          <Input
            id="email"
            label="Email"
            type="email"
            value={formEmail}
            onChange={(e) => setFormEmail(e.target.value)}
            disabled={!!editing}
            required
          />
          <Select
            id="papel"
            label="Papel"
            value={formPapel}
            onChange={(e) => setFormPapel(e.target.value as PapelUsuario)}
            options={Object.entries(PAPEL_LABELS).map(([k, v]) => ({ value: k, label: v }))}
            required
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} loading={saving}>Salvar</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
