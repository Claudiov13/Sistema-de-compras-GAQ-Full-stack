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
import type { EtapaFluxo, FluxoAprovacao, Modalidade, PapelUsuario, StatusRequisicao, TipoRota } from '@/lib/types'
import { Edit2, GitBranch, Plus } from 'lucide-react'

const PAPEL_OPCOES = [
  'GRUPO_COMPRADORES',
  'GRUPO_CONTRATOS',
  'CHEFE_COMPRA_DIRETA',
  'CHEFE_LICITACAO',
  'GERENTE_GAQ',
  'ADMIN',
].map((value) => ({ value, label: value.replaceAll('_', ' ') }))

const STATUS_OPCOES = [
  'EM_APROVACAO',
  'EM_APROVACAO_CHEFE_NEGOCIACAO_DIRETA',
  'EM_APROVACAO_CHEFE_LICITACAO',
  'APROVADO_COMPRADORES_CONTRATOS',
  'EM_ANDAMENTO',
  'RECUSADO',
].map((value) => ({ value, label: value.replaceAll('_', ' ') }))

export default function RoteamentoAdminPage() {
  const { isAdmin } = useAuth()
  const [fluxos, setFluxos] = useState<FluxoAprovacao[]>([])
  const [modalidades, setModalidades] = useState<Modalidade[]>([])
  const [fluxoModalOpen, setFluxoModalOpen] = useState(false)
  const [etapaModalOpen, setEtapaModalOpen] = useState(false)
  const [editingFluxo, setEditingFluxo] = useState<FluxoAprovacao | null>(null)
  const [editingEtapa, setEditingEtapa] = useState<EtapaFluxo | null>(null)
  const [selectedFluxoId, setSelectedFluxoId] = useState('')
  const [fluxoForm, setFluxoForm] = useState({ nome: '', tipo_rota: 'NEGOCIACAO_DIRETA' as TipoRota, modalidade_id: '', ordem: '0' })
  const [etapaForm, setEtapaForm] = useState({
    nome: '',
    ordem: '1',
    papel_responsavel: 'GRUPO_COMPRADORES' as PapelUsuario,
    grupo_aprovacao: 'COMPRADORES',
    status_entrada: 'EM_APROVACAO' as StatusRequisicao,
    status_saida_aprovacao: 'EM_ANDAMENTO' as StatusRequisicao,
    status_saida_recusa: 'RECUSADO' as StatusRequisicao,
  })

  async function load() {
    const supabase = createClient()
    const [fluxosRes, modalidadesRes] = await Promise.all([
      supabase.from('fluxos_aprovacao').select('*, etapas:etapas_fluxo(*)').order('ordem'),
      supabase.from('modalidades').select('*').eq('ativa', true).order('nome'),
    ])
    if (fluxosRes.data) setFluxos(fluxosRes.data as unknown as FluxoAprovacao[])
    if (modalidadesRes.data) setModalidades(modalidadesRes.data as Modalidade[])
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void load()
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  function openFluxo(fluxo?: FluxoAprovacao) {
    setEditingFluxo(fluxo || null)
    setFluxoForm({
      nome: fluxo?.nome || '',
      tipo_rota: fluxo?.tipo_rota || 'NEGOCIACAO_DIRETA',
      modalidade_id: fluxo?.modalidade_id || '',
      ordem: String(fluxo?.ordem || 0),
    })
    setFluxoModalOpen(true)
  }

  function openEtapa(fluxoId: string, etapa?: EtapaFluxo) {
    setSelectedFluxoId(fluxoId)
    setEditingEtapa(etapa || null)
    setEtapaForm({
      nome: etapa?.nome || '',
      ordem: String(etapa?.ordem || 1),
      papel_responsavel: etapa?.papel_responsavel || 'GRUPO_COMPRADORES',
      grupo_aprovacao: etapa?.grupo_aprovacao || 'COMPRADORES',
      status_entrada: etapa?.status_entrada || 'EM_APROVACAO',
      status_saida_aprovacao: etapa?.status_saida_aprovacao || 'EM_ANDAMENTO',
      status_saida_recusa: etapa?.status_saida_recusa || 'RECUSADO',
    })
    setEtapaModalOpen(true)
  }

  async function saveFluxo() {
    const supabase = createClient()
    const payload = {
      nome: fluxoForm.nome,
      tipo_rota: fluxoForm.tipo_rota,
      modalidade_id: fluxoForm.modalidade_id || null,
      ordem: Number(fluxoForm.ordem || 0),
      ativo: true,
    }
    if (editingFluxo) {
      await supabase.from('fluxos_aprovacao').update(payload).eq('id', editingFluxo.id)
    } else {
      await supabase.from('fluxos_aprovacao').insert(payload)
    }
    setFluxoModalOpen(false)
    load()
  }

  async function saveEtapa() {
    const supabase = createClient()
    const payload = {
      fluxo_id: selectedFluxoId,
      nome: etapaForm.nome,
      ordem: Number(etapaForm.ordem || 1),
      papel_responsavel: etapaForm.papel_responsavel,
      grupo_aprovacao: etapaForm.grupo_aprovacao,
      status_entrada: etapaForm.status_entrada,
      status_saida_aprovacao: etapaForm.status_saida_aprovacao,
      status_saida_recusa: etapaForm.status_saida_recusa,
      ativa: true,
    }
    if (editingEtapa) {
      await supabase.from('etapas_fluxo').update(payload).eq('id', editingEtapa.id)
    } else {
      await supabase.from('etapas_fluxo').insert(payload)
    }
    setEtapaModalOpen(false)
    load()
  }

  if (!isAdmin) return null

  return (
    <div>
      <Header title="Roteamento de aprovacao" subtitle="Edite os fluxos e etapas sem alterar codigo" />

      <div className="p-8 space-y-6 animate-fade-in">
        <div className="flex justify-end">
          <Button onClick={() => openFluxo()}>
            <Plus size={18} />
            Novo fluxo
          </Button>
        </div>

        <div className="space-y-4">
          {fluxos.map((fluxo) => (
            <Card key={fluxo.id}>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-amber-950">{fluxo.nome}</h3>
                      {fluxo.tipo_rota && <Badge variant="info">{fluxo.tipo_rota}</Badge>}
                    </div>
                    <p className="text-xs text-amber-500">
                      Ordem: {fluxo.ordem} | Modalidade vinculada: {modalidades.find((item) => item.id === fluxo.modalidade_id)?.nome || 'Padrao por rota'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEtapa(fluxo.id)}>
                      <Plus size={14} />
                      Nova etapa
                    </Button>
                    <button onClick={() => openFluxo(fluxo)} className="rounded-xl p-2 text-amber-600 hover:bg-amber-50">
                      <Edit2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="grid gap-3">
                  {(fluxo.etapas || []).sort((a, b) => a.ordem - b.ordem).map((etapa) => (
                    <div key={etapa.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-100 bg-amber-50/50 px-4 py-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <GitBranch size={14} className="text-amber-600" />
                          <p className="text-sm font-semibold text-amber-900">{etapa.nome}</p>
                          <Badge>Ordem {etapa.ordem}</Badge>
                        </div>
                        <p className="text-xs text-amber-500">
                          {etapa.papel_responsavel} | Entrada: {etapa.status_entrada} | Aprovado: {etapa.status_saida_aprovacao || '--'}
                        </p>
                      </div>
                      <button onClick={() => openEtapa(fluxo.id, etapa)} className="rounded-xl p-2 text-amber-600 hover:bg-white">
                        <Edit2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Modal open={fluxoModalOpen} onClose={() => setFluxoModalOpen(false)} title={editingFluxo ? 'Editar fluxo' : 'Novo fluxo'}>
        <div className="space-y-4">
          <Input id="nome" label="Nome do fluxo" value={fluxoForm.nome} onChange={(event) => setFluxoForm((prev) => ({ ...prev, nome: event.target.value }))} />
          <div className="grid grid-cols-2 gap-4">
            <Select id="tipo_rota" label="Tipo de rota" options={[{ value: 'NEGOCIACAO_DIRETA', label: 'Negociacao direta' }, { value: 'LICITACAO', label: 'Licitacao' }]} value={fluxoForm.tipo_rota} onChange={(event) => setFluxoForm((prev) => ({ ...prev, tipo_rota: event.target.value as TipoRota }))} />
            <Input id="ordem" label="Ordem" type="number" value={fluxoForm.ordem} onChange={(event) => setFluxoForm((prev) => ({ ...prev, ordem: event.target.value }))} />
          </div>
          <Select id="modalidade_id" label="Modalidade vinculada (opcional)" placeholder="Padrao por rota" options={modalidades.map((modalidade) => ({ value: modalidade.id, label: modalidade.nome }))} value={fluxoForm.modalidade_id} onChange={(event) => setFluxoForm((prev) => ({ ...prev, modalidade_id: event.target.value }))} />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setFluxoModalOpen(false)}>Cancelar</Button>
            <Button onClick={saveFluxo}>Salvar</Button>
          </div>
        </div>
      </Modal>

      <Modal open={etapaModalOpen} onClose={() => setEtapaModalOpen(false)} title={editingEtapa ? 'Editar etapa' : 'Nova etapa'}>
        <div className="space-y-4">
          <Input id="nome_etapa" label="Nome da etapa" value={etapaForm.nome} onChange={(event) => setEtapaForm((prev) => ({ ...prev, nome: event.target.value }))} />
          <div className="grid grid-cols-2 gap-4">
            <Input id="ordem_etapa" label="Ordem" type="number" value={etapaForm.ordem} onChange={(event) => setEtapaForm((prev) => ({ ...prev, ordem: event.target.value }))} />
            <Input id="grupo_aprovacao" label="Grupo de aprovacao" value={etapaForm.grupo_aprovacao} onChange={(event) => setEtapaForm((prev) => ({ ...prev, grupo_aprovacao: event.target.value }))} />
          </div>
          <Select id="papel_responsavel" label="Papel responsavel" options={PAPEL_OPCOES} value={etapaForm.papel_responsavel} onChange={(event) => setEtapaForm((prev) => ({ ...prev, papel_responsavel: event.target.value as PapelUsuario }))} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Select id="status_entrada" label="Status de entrada" options={STATUS_OPCOES} value={etapaForm.status_entrada} onChange={(event) => setEtapaForm((prev) => ({ ...prev, status_entrada: event.target.value as StatusRequisicao }))} />
            <Select id="status_aprovado" label="Status ao aprovar" options={STATUS_OPCOES} value={etapaForm.status_saida_aprovacao} onChange={(event) => setEtapaForm((prev) => ({ ...prev, status_saida_aprovacao: event.target.value as StatusRequisicao }))} />
            <Select id="status_recusa" label="Status ao recusar" options={STATUS_OPCOES} value={etapaForm.status_saida_recusa} onChange={(event) => setEtapaForm((prev) => ({ ...prev, status_saida_recusa: event.target.value as StatusRequisicao }))} />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setEtapaModalOpen(false)}>Cancelar</Button>
            <Button onClick={saveEtapa}>Salvar</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
