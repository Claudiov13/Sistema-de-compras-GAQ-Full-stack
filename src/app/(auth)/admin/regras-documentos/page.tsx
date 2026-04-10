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
import { formatCurrency } from '@/lib/utils'
import type { RegraDocumento, DocumentoPadrao, Modalidade } from '@/lib/types'
import { Plus, Trash2, FileText, ChevronDown, ChevronUp } from 'lucide-react'

export default function RegrasDocumentosPage() {
  const { isAdmin } = useAuth()
  const [regras, setRegras] = useState<RegraDocumento[]>([])
  const [modalidades, setModalidades] = useState<Modalidade[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRegra, setEditingRegra] = useState<RegraDocumento | null>(null)

  // Form
  const [formNome, setFormNome] = useState('')
  const [formModalidade, setFormModalidade] = useState('')
  const [formValorMin, setFormValorMin] = useState('')
  const [formValorMax, setFormValorMax] = useState('')
  const [saving, setSaving] = useState(false)

  // Document form
  const [docModalOpen, setDocModalOpen] = useState(false)
  const [docRegraId, setDocRegraId] = useState('')
  const [docNome, setDocNome] = useState('')
  const [docTipo, setDocTipo] = useState('')
  const [docObrigatorio, setDocObrigatorio] = useState(true)

  async function loadData() {
    const supabase = createClient()
    const [regrasRes, modRes] = await Promise.all([
      supabase.from('regras_documentos')
        .select('*, documentos_padrao(*)')
        .eq('ativa', true)
        .order('nome'),
      supabase.from('modalidades').select('*').eq('ativa', true).order('nome'),
    ])
    if (regrasRes.data) setRegras(regrasRes.data as unknown as RegraDocumento[])
    if (modRes.data) setModalidades(modRes.data as Modalidade[])
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadData() }, [])

  const openNewRegra = () => {
    setEditingRegra(null)
    setFormNome('')
    setFormModalidade('')
    setFormValorMin('')
    setFormValorMax('')
    setModalOpen(true)
  }

  const handleSaveRegra = async () => {
    setSaving(true)
    const supabase = createClient()
    const payload = {
      nome: formNome,
      modalidade_id: formModalidade || null,
      valor_min: formValorMin ? parseFloat(formValorMin) : null,
      valor_max: formValorMax ? parseFloat(formValorMax) : null,
    }

    if (editingRegra) {
      await supabase.from('regras_documentos').update(payload).eq('id', editingRegra.id)
    } else {
      await supabase.from('regras_documentos').insert({ ...payload, ativa: true })
    }

    setModalOpen(false)
    setSaving(false)
    loadData()
  }

  const openAddDoc = (regraId: string) => {
    setDocRegraId(regraId)
    setDocNome('')
    setDocTipo('')
    setDocObrigatorio(true)
    setDocModalOpen(true)
  }

  const handleSaveDoc = async () => {
    const supabase = createClient()
    await supabase.from('documentos_padrao').insert({
      regra_id: docRegraId,
      nome: docNome,
      tipo: docTipo || null,
      obrigatorio: docObrigatorio,
      ordem: 0,
    })
    setDocModalOpen(false)
    loadData()
  }

  const deleteDoc = async (docId: string) => {
    if (!confirm('Remover este documento?')) return
    const supabase = createClient()
    await supabase.from('documentos_padrao').delete().eq('id', docId)
    loadData()
  }

  if (!isAdmin) return null

  return (
    <div>
      <Header title="Regras de Documentos" subtitle="Configure documentos obrigatórios por modalidade e faixa de valor" />

      <div className="p-8 space-y-6 animate-fade-in">
        <div className="flex justify-end">
          <Button onClick={openNewRegra}>
            <Plus size={18} />
            Nova Regra de Documentos
          </Button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-amber-400">Carregando...</div>
        ) : regras.length === 0 ? (
          <div className="p-12 text-center text-amber-400">Nenhuma regra cadastrada</div>
        ) : (
          <div className="space-y-4">
            {regras.map((r) => {
              const isExpanded = expanded === r.id
              const docs = r.documentos_padrao || []
              return (
                <Card key={r.id}>
                  <div
                    className="flex items-center justify-between px-6 py-4 cursor-pointer hover:bg-amber-50/40 transition-colors"
                    onClick={() => setExpanded(isExpanded ? null : r.id)}
                  >
                    <div className="flex items-center gap-4">
                      <FileText size={20} className="text-amber-500" />
                      <div>
                        <h3 className="text-sm font-bold text-amber-900">{r.nome}</h3>
                        <div className="flex gap-3 mt-0.5">
                          {r.modalidade_id && (
                            <span className="text-xs text-amber-500">
                              Modalidade: {modalidades.find(m => m.id === r.modalidade_id)?.nome || '—'}
                            </span>
                          )}
                          {(r.valor_min != null || r.valor_max != null) && (
                            <span className="text-xs text-amber-500">
                              Valor: {r.valor_min != null ? formatCurrency(r.valor_min) : '0'} - {r.valor_max != null ? formatCurrency(r.valor_max) : 'sem limite'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge>{docs.length} documento(s)</Badge>
                      {isExpanded ? <ChevronUp size={16} className="text-amber-400" /> : <ChevronDown size={16} className="text-amber-400" />}
                    </div>
                  </div>

                  {isExpanded && (
                    <CardContent className="border-t border-amber-100 pt-4 animate-fade-in">
                      {docs.length === 0 ? (
                        <p className="text-sm text-amber-400 text-center py-4">Nenhum documento configurado</p>
                      ) : (
                        <div className="space-y-2 mb-4">
                          {docs.map((d: DocumentoPadrao) => (
                            <div key={d.id} className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-100">
                              <div className="flex items-center gap-3">
                                <FileText size={16} className="text-amber-500" />
                                <div>
                                  <p className="text-sm font-semibold text-amber-900">{d.nome}</p>
                                  <p className="text-xs text-amber-400">{d.tipo || 'Qualquer tipo'}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant={d.obrigatorio ? 'warning' : 'default'}>
                                  {d.obrigatorio ? 'Obrigatório' : 'Opcional'}
                                </Badge>
                                <button onClick={() => deleteDoc(d.id)} className="p-1.5 rounded-lg hover:bg-red-50">
                                  <Trash2 size={14} className="text-red-400" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      <Button variant="outline" size="sm" onClick={() => openAddDoc(r.id)}>
                        <Plus size={14} />
                        Adicionar Documento
                      </Button>
                    </CardContent>
                  )}
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Regra Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingRegra ? 'Editar Regra' : 'Nova Regra'}>
        <div className="space-y-4">
          <Input id="nome" label="Nome" value={formNome} onChange={(e) => setFormNome(e.target.value)} required />
          <Select id="modalidade" label="Modalidade (opcional)" placeholder="Todas" options={modalidades.map(m => ({ value: m.id, label: m.nome }))} value={formModalidade} onChange={(e) => setFormModalidade(e.target.value)} />
          <div className="grid grid-cols-2 gap-4">
            <Input id="valor_min" label="Valor Mínimo" type="number" step="0.01" value={formValorMin} onChange={(e) => setFormValorMin(e.target.value)} />
            <Input id="valor_max" label="Valor Máximo" type="number" step="0.01" value={formValorMax} onChange={(e) => setFormValorMax(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSaveRegra} loading={saving}>Salvar</Button>
          </div>
        </div>
      </Modal>

      {/* Doc Modal */}
      <Modal open={docModalOpen} onClose={() => setDocModalOpen(false)} title="Adicionar Documento">
        <div className="space-y-4">
          <Input id="doc_nome" label="Nome do Documento" value={docNome} onChange={(e) => setDocNome(e.target.value)} required />
          <Input id="doc_tipo" label="Tipo (ex: PDF, DOC)" value={docTipo} onChange={(e) => setDocTipo(e.target.value)} />
          <label className="flex items-center gap-2 text-sm text-amber-800">
            <input type="checkbox" checked={docObrigatorio} onChange={(e) => setDocObrigatorio(e.target.checked)} className="rounded border-amber-300 text-amber-600" />
            Obrigatório
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setDocModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSaveDoc}>Salvar</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
