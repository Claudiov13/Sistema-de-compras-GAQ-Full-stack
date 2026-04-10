'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input, Textarea } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase'
import type { PerguntaClassificacao } from '@/lib/types'
import { Plus, Edit2, Trash2, GripVertical, ToggleLeft, ToggleRight, HelpCircle } from 'lucide-react'

export default function PerguntasAdminPage() {
  const { isAdmin } = useAuth()
  const [perguntas, setPerguntas] = useState<PerguntaClassificacao[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<PerguntaClassificacao | null>(null)
  const [formTexto, setFormTexto] = useState('')
  const [formAjuda, setFormAjuda] = useState('')
  const [formOrdem, setFormOrdem] = useState('0')
  const [saving, setSaving] = useState(false)

  async function loadData() {
    const supabase = createClient()
    const { data } = await supabase.from('perguntas_classificacao').select('*').order('ordem')
    if (data) setPerguntas(data as PerguntaClassificacao[])
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadData() }, [])

  const openNew = () => {
    setEditing(null)
    setFormTexto('')
    setFormAjuda('')
    setFormOrdem((perguntas.length + 1).toString())
    setModalOpen(true)
  }

  const openEdit = (p: PerguntaClassificacao) => {
    setEditing(p)
    setFormTexto(p.texto)
    setFormAjuda(p.descricao_ajuda || '')
    setFormOrdem(p.ordem.toString())
    setModalOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    const supabase = createClient()
    const payload = {
      texto: formTexto,
      descricao_ajuda: formAjuda || null,
      ordem: parseInt(formOrdem),
    }

    if (editing) {
      await supabase.from('perguntas_classificacao').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('perguntas_classificacao').insert({ ...payload, ativa: true })
    }

    setModalOpen(false)
    setSaving(false)
    loadData()
  }

  const toggleAtiva = async (p: PerguntaClassificacao) => {
    const supabase = createClient()
    await supabase.from('perguntas_classificacao').update({ ativa: !p.ativa }).eq('id', p.id)
    loadData()
  }

  const deletePergunta = async (p: PerguntaClassificacao) => {
    if (!confirm('Remover esta pergunta?')) return
    const supabase = createClient()
    await supabase.from('perguntas_classificacao').delete().eq('id', p.id)
    loadData()
  }

  if (!isAdmin) return null

  return (
    <div>
      <Header title="Perguntas de Classificação" subtitle="Gerencie as perguntas exibidas no formulário de requisição" />

      <div className="p-8 space-y-6 animate-fade-in">
        <div className="flex justify-end">
          <Button onClick={openNew}>
            <Plus size={18} />
            Nova Pergunta
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-12 text-center text-amber-400">Carregando...</div>
            ) : perguntas.length === 0 ? (
              <div className="p-12 text-center">
                <HelpCircle size={48} className="mx-auto text-amber-200 mb-4" />
                <p className="text-amber-600 font-semibold">Nenhuma pergunta cadastrada</p>
              </div>
            ) : (
              <div className="divide-y divide-amber-50">
                {perguntas.map((p, i) => (
                  <div key={p.id} className="flex items-center gap-4 px-6 py-4 hover:bg-amber-50/40 transition-colors animate-fade-in" style={{ animationDelay: `${i * 0.03}s` }}>
                    <div className="flex items-center gap-2 text-amber-300">
                      <GripVertical size={16} />
                      <span className="text-xs font-bold text-amber-500 w-6">{p.ordem}</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-amber-900">{p.texto}</p>
                      {p.descricao_ajuda && (
                        <p className="text-xs text-amber-500 mt-0.5">{p.descricao_ajuda}</p>
                      )}
                    </div>
                    <Badge variant={p.ativa ? 'success' : 'danger'}>
                      {p.ativa ? 'Ativa' : 'Inativa'}
                    </Badge>
                    <div className="flex items-center gap-1">
                      <button onClick={() => toggleAtiva(p)} className="p-2 rounded-lg hover:bg-amber-50" title={p.ativa ? 'Desativar' : 'Ativar'}>
                        {p.ativa ? <ToggleRight size={16} className="text-emerald-500" /> : <ToggleLeft size={16} className="text-gray-400" />}
                      </button>
                      <button onClick={() => openEdit(p)} className="p-2 rounded-lg hover:bg-amber-50" title="Editar">
                        <Edit2 size={16} className="text-amber-500" />
                      </button>
                      <button onClick={() => deletePergunta(p)} className="p-2 rounded-lg hover:bg-red-50" title="Remover">
                        <Trash2 size={16} className="text-red-400" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Pergunta' : 'Nova Pergunta'}>
        <div className="space-y-4">
          <Input id="texto" label="Texto da Pergunta" value={formTexto} onChange={(e) => setFormTexto(e.target.value)} required />
          <Textarea id="ajuda" label="Texto de Ajuda (opcional)" value={formAjuda} onChange={(e) => setFormAjuda(e.target.value)} placeholder="Explicação detalhada para ajudar o requisitante..." />
          <Input id="ordem" label="Ordem de Exibição" type="number" value={formOrdem} onChange={(e) => setFormOrdem(e.target.value)} required />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} loading={saving}>Salvar</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
