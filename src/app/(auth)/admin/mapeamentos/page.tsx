'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase'
import type { CampoRequisicaoAdmin, MapeamentoColunaExterna, OrigemMapeamento } from '@/lib/types'
import { Edit2, FileSpreadsheet, Plus } from 'lucide-react'

const ORIGEM_OPCOES = [
  { value: 'EXCEL', label: 'Excel' },
  { value: 'IMPORTACAO_MANUAL', label: 'Importacao manual' },
  { value: 'API_EXTERNA', label: 'API externa' },
]

const initialForm = {
  nome_mapeamento: '',
  origem: 'EXCEL' as OrigemMapeamento,
  aba_origem: 'Demandas',
  coluna_origem: '',
  campo_chave: '',
  tipo_conversao: 'texto',
  formato_data: '',
  ordem: '0',
  obrigatorio: false,
}

export default function MapeamentosAdminPage() {
  const { isAdmin } = useAuth()
  const [mapeamentos, setMapeamentos] = useState<MapeamentoColunaExterna[]>([])
  const [campos, setCampos] = useState<CampoRequisicaoAdmin[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<MapeamentoColunaExterna | null>(null)
  const [form, setForm] = useState(initialForm)

  async function load() {
    const supabase = createClient()
    const [mapeamentosRes, camposRes] = await Promise.all([
      supabase.from('mapeamentos_colunas_externas').select('*').order('ordem'),
      supabase.from('campos_requisicao_admin').select('*').eq('ativo', true).order('secao').order('ordem'),
    ])
    if (mapeamentosRes.data) setMapeamentos(mapeamentosRes.data as MapeamentoColunaExterna[])
    if (camposRes.data) setCampos(camposRes.data as CampoRequisicaoAdmin[])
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

  function openEdit(item: MapeamentoColunaExterna) {
    setEditing(item)
    setForm({
      nome_mapeamento: item.nome_mapeamento,
      origem: item.origem,
      aba_origem: item.aba_origem || '',
      coluna_origem: item.coluna_origem,
      campo_chave: item.campo_chave,
      tipo_conversao: item.tipo_conversao,
      formato_data: item.formato_data || '',
      ordem: String(item.ordem),
      obrigatorio: item.obrigatorio,
    })
    setModalOpen(true)
  }

  async function handleSave() {
    const supabase = createClient()
    const payload = {
      nome_mapeamento: form.nome_mapeamento,
      origem: form.origem,
      aba_origem: form.aba_origem || null,
      coluna_origem: form.coluna_origem,
      campo_chave: form.campo_chave,
      tipo_conversao: form.tipo_conversao,
      formato_data: form.formato_data || null,
      ordem: Number(form.ordem || 0),
      obrigatorio: form.obrigatorio,
      ativo: true,
    }

    if (editing) {
      await supabase.from('mapeamentos_colunas_externas').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('mapeamentos_colunas_externas').insert(payload)
    }

    setModalOpen(false)
    load()
  }

  if (!isAdmin) return null

  return (
    <div>
      <Header title="Mapeamento de colunas" subtitle="Conecte planilhas e fontes externas ao schema PostgreSQL" />

      <div className="p-8 space-y-6 animate-fade-in">
        <div className="flex justify-between items-center">
          <p className="text-sm text-amber-600">Use esses mapeamentos para alinhar colunas do Excel e importacoes com o schema.</p>
          <Button onClick={openNew}>
            <Plus size={18} />
            Novo mapeamento
          </Button>
        </div>

        <div className="grid gap-4">
          {mapeamentos.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileSpreadsheet size={16} className="text-amber-600" />
                    <h3 className="text-sm font-bold text-amber-950">{item.nome_mapeamento}</h3>
                    <Badge variant="info">{item.origem}</Badge>
                    {item.obrigatorio && <Badge variant="warning">Obrigatorio</Badge>}
                  </div>
                  <p className="text-sm text-amber-700">
                    {item.aba_origem || 'Sem aba'} / {item.coluna_origem} → {item.campo_chave}
                  </p>
                  <p className="text-xs text-amber-500">
                    Conversao: {item.tipo_conversao} {item.formato_data ? `| Formato data: ${item.formato_data}` : ''}
                  </p>
                </div>
                <button onClick={() => openEdit(item)} className="rounded-xl p-2 text-amber-600 hover:bg-amber-50">
                  <Edit2 size={16} />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar mapeamento' : 'Novo mapeamento'} size="lg">
        <div className="space-y-4">
          <Input id="nome_mapeamento" label="Nome do mapeamento" value={form.nome_mapeamento} onChange={(event) => setForm((prev) => ({ ...prev, nome_mapeamento: event.target.value }))} />
          <div className="grid grid-cols-2 gap-4">
            <Select id="origem" label="Origem" options={ORIGEM_OPCOES} value={form.origem} onChange={(event) => setForm((prev) => ({ ...prev, origem: event.target.value as OrigemMapeamento }))} />
            <Input id="ordem" label="Ordem" type="number" value={form.ordem} onChange={(event) => setForm((prev) => ({ ...prev, ordem: event.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input id="aba_origem" label="Aba de origem" value={form.aba_origem} onChange={(event) => setForm((prev) => ({ ...prev, aba_origem: event.target.value }))} />
            <Input id="coluna_origem" label="Coluna de origem" value={form.coluna_origem} onChange={(event) => setForm((prev) => ({ ...prev, coluna_origem: event.target.value }))} />
          </div>
          <Select id="campo_chave" label="Campo de destino" options={campos.map((campo) => ({ value: campo.chave, label: `${campo.rotulo} (${campo.chave})` }))} value={form.campo_chave} onChange={(event) => setForm((prev) => ({ ...prev, campo_chave: event.target.value }))} />
          <div className="grid grid-cols-2 gap-4">
            <Input id="tipo_conversao" label="Tipo de conversao" value={form.tipo_conversao} onChange={(event) => setForm((prev) => ({ ...prev, tipo_conversao: event.target.value }))} />
            <Input id="formato_data" label="Formato de data" value={form.formato_data} onChange={(event) => setForm((prev) => ({ ...prev, formato_data: event.target.value }))} />
          </div>
          <label className="flex items-center gap-2 text-sm text-amber-800">
            <input type="checkbox" checked={form.obrigatorio} onChange={(event) => setForm((prev) => ({ ...prev, obrigatorio: event.target.checked }))} className="rounded border-amber-300 text-amber-600" />
            Coluna obrigatoria para a importacao
          </label>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave}>Salvar</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
