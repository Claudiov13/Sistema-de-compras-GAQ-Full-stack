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
import type { RegraModalidade, Modalidade } from '@/lib/types'
import { Plus, Edit2, Trash2, ArrowUpDown, ToggleLeft, ToggleRight } from 'lucide-react'

export default function RegrasModalidadePage() {
  const { isAdmin } = useAuth()
  const [regras, setRegras] = useState<RegraModalidade[]>([])
  const [modalidades, setModalidades] = useState<Modalidade[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<RegraModalidade | null>(null)
  const [saving, setSaving] = useState(false)

  // Form state
  const [formNome, setFormNome] = useState('')
  const [formPrioridade, setFormPrioridade] = useState('0')
  const [formModalidade, setFormModalidade] = useState('')
  const [formTipoObjeto, setFormTipoObjeto] = useState('')
  const [formValorMin, setFormValorMin] = useState('')
  const [formValorMax, setFormValorMax] = useState('')
  const [formFornecedorExclusivo, setFormFornecedorExclusivo] = useState<string>('')
  const [formArpVigente, setFormArpVigente] = useState<string>('')
  const [formCredenciamento, setFormCredenciamento] = useState<string>('')
  const [formPalavraChave, setFormPalavraChave] = useState('')

  async function loadData() {
    const supabase = createClient()
    const [regrasRes, modRes] = await Promise.all([
      supabase.from('regras_modalidade')
        .select('*, modalidade_resultante:modalidades!regras_modalidade_modalidade_resultante_id_fkey(nome, tipo_rota)')
        .order('prioridade'),
      supabase.from('modalidades').select('*').eq('ativa', true).order('nome'),
    ])
    if (regrasRes.data) setRegras(regrasRes.data as unknown as RegraModalidade[])
    if (modRes.data) setModalidades(modRes.data as Modalidade[])
    setLoading(false)
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadData() }, [])

  const openNew = () => {
    setEditing(null)
    setFormNome('')
    setFormPrioridade('0')
    setFormModalidade('')
    setFormTipoObjeto('')
    setFormValorMin('')
    setFormValorMax('')
    setFormFornecedorExclusivo('')
    setFormArpVigente('')
    setFormCredenciamento('')
    setFormPalavraChave('')
    setModalOpen(true)
  }

  const openEdit = (r: RegraModalidade) => {
    setEditing(r)
    setFormNome(r.nome)
    setFormPrioridade(r.prioridade.toString())
    setFormModalidade(r.modalidade_resultante_id)
    setFormTipoObjeto(r.tipo_objeto || '')
    setFormValorMin(r.valor_min?.toString() || '')
    setFormValorMax(r.valor_max?.toString() || '')
    setFormFornecedorExclusivo(r.fornecedor_exclusivo == null ? '' : r.fornecedor_exclusivo.toString())
    setFormArpVigente(r.arp_vigente == null ? '' : r.arp_vigente.toString())
    setFormCredenciamento(r.credenciamento == null ? '' : r.credenciamento.toString())
    setFormPalavraChave(r.palavra_chave_objeto || '')
    setModalOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    const supabase = createClient()
    const payload = {
      nome: formNome,
      prioridade: parseInt(formPrioridade),
      modalidade_resultante_id: formModalidade,
      tipo_objeto: formTipoObjeto || null,
      valor_min: formValorMin ? parseFloat(formValorMin) : null,
      valor_max: formValorMax ? parseFloat(formValorMax) : null,
      fornecedor_exclusivo: formFornecedorExclusivo === '' ? null : formFornecedorExclusivo === 'true',
      arp_vigente: formArpVigente === '' ? null : formArpVigente === 'true',
      credenciamento: formCredenciamento === '' ? null : formCredenciamento === 'true',
      palavra_chave_objeto: formPalavraChave || null,
    }

    if (editing) {
      await supabase.from('regras_modalidade').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('regras_modalidade').insert({ ...payload, ativa: true })
    }

    setModalOpen(false)
    setSaving(false)
    loadData()
  }

  const toggleAtiva = async (r: RegraModalidade) => {
    const supabase = createClient()
    await supabase.from('regras_modalidade').update({ ativa: !r.ativa }).eq('id', r.id)
    loadData()
  }

  const deleteRegra = async (r: RegraModalidade) => {
    if (!confirm('Remover esta regra?')) return
    const supabase = createClient()
    await supabase.from('regras_modalidade').delete().eq('id', r.id)
    loadData()
  }

  if (!isAdmin) return null

  const boolOpts = [
    { value: '', label: 'Qualquer' },
    { value: 'true', label: 'Sim' },
    { value: 'false', label: 'Não' },
  ]

  return (
    <div>
      <Header title="Regras de Modalidade" subtitle="Configure as regras automáticas de determinação de modalidade" />

      <div className="p-8 space-y-6 animate-fade-in">
        <div className="flex justify-between items-center">
          <p className="text-sm text-amber-600">
            As regras são avaliadas por prioridade (menor = maior prioridade). A primeira regra que corresponder define a modalidade.
          </p>
          <Button onClick={openNew}>
            <Plus size={18} />
            Nova Regra
          </Button>
        </div>

        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-12 text-center text-amber-400">Carregando...</div>
            ) : regras.length === 0 ? (
              <div className="p-12 text-center text-amber-400">Nenhuma regra cadastrada</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-amber-100 bg-amber-50/40">
                      <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">
                        <span className="flex items-center gap-1"><ArrowUpDown size={12} /> Prioridade</span>
                      </th>
                      <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Nome</th>
                      <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Condições</th>
                      <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Modalidade Resultante</th>
                      <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Status</th>
                      <th className="text-right px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {regras.map((r) => (
                      <tr key={r.id} className="border-b border-amber-50 hover:bg-amber-50/40 transition-colors">
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-amber-100 text-amber-800 text-xs font-bold">
                            {r.prioridade}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-amber-900">{r.nome}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {r.tipo_objeto && <Badge>Tipo: {r.tipo_objeto}</Badge>}
                            {r.fornecedor_exclusivo != null && <Badge>Forn. Exclusivo: {r.fornecedor_exclusivo ? 'Sim' : 'Não'}</Badge>}
                            {r.arp_vigente != null && <Badge>ARP: {r.arp_vigente ? 'Sim' : 'Não'}</Badge>}
                            {r.credenciamento != null && <Badge>Credenc.: {r.credenciamento ? 'Sim' : 'Não'}</Badge>}
                            {r.valor_min != null && <Badge>Min: {formatCurrency(r.valor_min)}</Badge>}
                            {r.valor_max != null && <Badge>Max: {formatCurrency(r.valor_max)}</Badge>}
                            {r.palavra_chave_objeto && <Badge>Palavras: {r.palavra_chave_objeto}</Badge>}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-amber-800">
                          {(r.modalidade_resultante as unknown as { nome: string })?.nome || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={r.ativa ? 'success' : 'danger'}>
                            {r.ativa ? 'Ativa' : 'Inativa'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => toggleAtiva(r)} className="p-2 rounded-lg hover:bg-amber-50" title={r.ativa ? 'Desativar' : 'Ativar'}>
                              {r.ativa ? <ToggleRight size={16} className="text-emerald-500" /> : <ToggleLeft size={16} className="text-gray-400" />}
                            </button>
                            <button onClick={() => openEdit(r)} className="p-2 rounded-lg hover:bg-amber-50" title="Editar">
                              <Edit2 size={16} className="text-amber-500" />
                            </button>
                            <button onClick={() => deleteRegra(r)} className="p-2 rounded-lg hover:bg-red-50" title="Remover">
                              <Trash2 size={16} className="text-red-400" />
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Regra' : 'Nova Regra'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input id="nome" label="Nome da Regra" value={formNome} onChange={(e) => setFormNome(e.target.value)} required />
            <Input id="prioridade" label="Prioridade" type="number" value={formPrioridade} onChange={(e) => setFormPrioridade(e.target.value)} required />
          </div>
          <Select
            id="modalidade"
            label="Modalidade Resultante"
            placeholder="Selecione..."
            options={modalidades.map(m => ({ value: m.id, label: m.nome }))}
            value={formModalidade}
            onChange={(e) => setFormModalidade(e.target.value)}
            required
          />
          <div className="border-t border-amber-100 pt-4">
            <h4 className="text-sm font-bold text-amber-800 mb-3">Condições (deixe vazio = qualquer)</h4>
            <div className="grid grid-cols-2 gap-4">
              <Select id="tipo_objeto" label="Tipo de Objeto" placeholder="Qualquer" options={[
                { value: 'MATERIAL', label: 'Material' },
                { value: 'SERVICO', label: 'Serviço' },
                { value: 'OBRA', label: 'Obra' },
                { value: 'CONSULTORIA', label: 'Consultoria' },
              ]} value={formTipoObjeto} onChange={(e) => setFormTipoObjeto(e.target.value)} />
              <Select id="fornecedor" label="Fornecedor Exclusivo" options={boolOpts} value={formFornecedorExclusivo} onChange={(e) => setFormFornecedorExclusivo(e.target.value)} />
              <Select id="arp" label="ARP Vigente" options={boolOpts} value={formArpVigente} onChange={(e) => setFormArpVigente(e.target.value)} />
              <Select id="credenc" label="Credenciamento" options={boolOpts} value={formCredenciamento} onChange={(e) => setFormCredenciamento(e.target.value)} />
              <Input id="valor_min" label="Valor Mínimo (R$)" type="number" step="0.01" value={formValorMin} onChange={(e) => setFormValorMin(e.target.value)} />
              <Input id="valor_max" label="Valor Máximo (R$)" type="number" step="0.01" value={formValorMax} onChange={(e) => setFormValorMax(e.target.value)} />
            </div>
            <Input id="palavras" label="Palavras-chave (separadas por vírgula)" value={formPalavraChave} onChange={(e) => setFormPalavraChave(e.target.value)} className="mt-4" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} loading={saving}>Salvar</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
