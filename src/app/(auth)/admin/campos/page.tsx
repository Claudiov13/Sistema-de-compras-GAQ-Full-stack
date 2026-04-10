'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Select, Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase'
import { TIPO_CAMPO_LABELS, type CampoRequisicaoAdmin, type TipoCampoFormulario } from '@/lib/types'
import { Edit2, Plus, Settings2 } from 'lucide-react'

const TIPO_OPCOES = Object.entries(TIPO_CAMPO_LABELS).map(([value, label]) => ({ value, label }))

const initialForm = {
  chave: '',
  rotulo: '',
  secao: 'dados_basicos',
  tipo_campo: 'TEXT' as TipoCampoFormulario,
  coluna_schema: '',
  placeholder: '',
  descricao_ajuda: '',
  ordem: '0',
  obrigatorio: false,
  visivel: true,
  editavel_requisitante: true,
}

export default function CamposAdminPage() {
  const { isAdmin } = useAuth()
  const [campos, setCampos] = useState<CampoRequisicaoAdmin[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CampoRequisicaoAdmin | null>(null)
  const [form, setForm] = useState(initialForm)

  async function load() {
    const supabase = createClient()
    const { data } = await supabase.from('campos_requisicao_admin').select('*').order('secao').order('ordem')
    if (data) setCampos(data as CampoRequisicaoAdmin[])
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void load()
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  function openNew() {
    setEditing(null)
    setForm(initialForm)
    setModalOpen(true)
  }

  function openEdit(campo: CampoRequisicaoAdmin) {
    setEditing(campo)
    setForm({
      chave: campo.chave,
      rotulo: campo.rotulo,
      secao: campo.secao,
      tipo_campo: campo.tipo_campo,
      coluna_schema: campo.coluna_schema,
      placeholder: campo.placeholder || '',
      descricao_ajuda: campo.descricao_ajuda || '',
      ordem: String(campo.ordem),
      obrigatorio: campo.obrigatorio,
      visivel: campo.visivel,
      editavel_requisitante: campo.editavel_requisitante,
    })
    setModalOpen(true)
  }

  async function handleSave() {
    const supabase = createClient()
    const payload = {
      chave: form.chave,
      rotulo: form.rotulo,
      secao: form.secao,
      tipo_campo: form.tipo_campo,
      coluna_schema: form.coluna_schema,
      placeholder: form.placeholder || null,
      descricao_ajuda: form.descricao_ajuda || null,
      ordem: Number(form.ordem || 0),
      obrigatorio: form.obrigatorio,
      visivel: form.visivel,
      editavel_requisitante: form.editavel_requisitante,
      editavel_admin: true,
      ativo: true,
    }

    if (editing) {
      await supabase.from('campos_requisicao_admin').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('campos_requisicao_admin').insert(payload)
    }

    setModalOpen(false)
    load()
  }

  if (!isAdmin) return null

  return (
    <div>
      <Header title="Campos da requisicao" subtitle="Controle labels, obrigatoriedade, visibilidade e coluna do schema" />

      <div className="p-8 space-y-6 animate-fade-in">
        <div className="flex justify-between items-center">
          <p className="text-sm text-amber-600">Esses campos alimentam o wizard e o mapeamento de importacao.</p>
          <Button onClick={openNew}>
            <Plus size={18} />
            Novo campo
          </Button>
        </div>

        <div className="grid gap-4">
          {campos.map((campo) => (
            <Card key={campo.id}>
              <CardContent className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-amber-950">{campo.rotulo}</h3>
                    <Badge>{campo.chave}</Badge>
                    <Badge variant="info">{TIPO_CAMPO_LABELS[campo.tipo_campo]}</Badge>
                    {!campo.visivel && <Badge variant="danger">Oculto</Badge>}
                  </div>
                  <p className="text-xs text-amber-500">
                    Secao: {campo.secao} | Coluna: {campo.coluna_schema} | Ordem: {campo.ordem}
                  </p>
                  {campo.descricao_ajuda && <p className="text-sm text-amber-700">{campo.descricao_ajuda}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={campo.obrigatorio ? 'warning' : 'default'}>
                    {campo.obrigatorio ? 'Obrigatorio' : 'Opcional'}
                  </Badge>
                  <button onClick={() => openEdit(campo)} className="rounded-xl p-2 text-amber-600 hover:bg-amber-50">
                    <Edit2 size={16} />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar campo' : 'Novo campo'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input id="chave" label="Chave" value={form.chave} onChange={(event) => setForm((prev) => ({ ...prev, chave: event.target.value }))} disabled={Boolean(editing)} />
            <Input id="rotulo" label="Rotulo" value={form.rotulo} onChange={(event) => setForm((prev) => ({ ...prev, rotulo: event.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input id="secao" label="Secao" value={form.secao} onChange={(event) => setForm((prev) => ({ ...prev, secao: event.target.value }))} />
            <Input id="coluna_schema" label="Coluna no schema" value={form.coluna_schema} onChange={(event) => setForm((prev) => ({ ...prev, coluna_schema: event.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select id="tipo_campo" label="Tipo de campo" options={TIPO_OPCOES} value={form.tipo_campo} onChange={(event) => setForm((prev) => ({ ...prev, tipo_campo: event.target.value as TipoCampoFormulario }))} />
            <Input id="ordem" label="Ordem" type="number" value={form.ordem} onChange={(event) => setForm((prev) => ({ ...prev, ordem: event.target.value }))} />
          </div>
          <Input id="placeholder" label="Placeholder" value={form.placeholder} onChange={(event) => setForm((prev) => ({ ...prev, placeholder: event.target.value }))} />
          <Textarea id="descricao_ajuda" label="Texto de ajuda" value={form.descricao_ajuda} onChange={(event) => setForm((prev) => ({ ...prev, descricao_ajuda: event.target.value }))} />
          <label className="flex items-center gap-2 text-sm text-amber-800">
            <input type="checkbox" checked={form.obrigatorio} onChange={(event) => setForm((prev) => ({ ...prev, obrigatorio: event.target.checked }))} className="rounded border-amber-300 text-amber-600" />
            Campo obrigatorio
          </label>
          <label className="flex items-center gap-2 text-sm text-amber-800">
            <input type="checkbox" checked={form.visivel} onChange={(event) => setForm((prev) => ({ ...prev, visivel: event.target.checked }))} className="rounded border-amber-300 text-amber-600" />
            Exibir no formulario
          </label>
          <label className="flex items-center gap-2 text-sm text-amber-800">
            <input type="checkbox" checked={form.editavel_requisitante} onChange={(event) => setForm((prev) => ({ ...prev, editavel_requisitante: event.target.checked }))} className="rounded border-amber-300 text-amber-600" />
            Editavel pelo requisitante
          </label>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave}>
              <Settings2 size={16} />
              Salvar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
