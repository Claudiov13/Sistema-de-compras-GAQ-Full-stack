'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Select, Textarea } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase'
import { formatCurrency, cn } from '@/lib/utils'
import {
  getCampoLabel,
  getCampoPlaceholder,
  getCampoRequired,
  getCampoVisible,
  getConfigScalar,
  resolveDocumentosObrigatorios,
  resolveModalidadeDaRequisicao,
} from '@/lib/workflow'
import type {
  AreaRequisitante,
  CampoRequisicaoAdmin,
  ConfiguracaoSistema,
  Modalidade,
  PerguntaClassificacao,
  RegraDocumento,
  RegraModalidade,
} from '@/lib/types'
import { AlertCircle, Check, ChevronLeft, ChevronRight, ClipboardList, Eye, FileText, Send, Upload } from 'lucide-react'

const STEPS = [
  { id: 1, name: 'Dados basicos', icon: FileText },
  { id: 2, name: 'Classificacao', icon: ClipboardList },
  { id: 3, name: 'Documentos', icon: Upload },
  { id: 4, name: 'Revisao', icon: Eye },
]

const TIPOS_OBJETO = [
  { value: 'MATERIAL', label: 'Material' },
  { value: 'SERVICO', label: 'Servico' },
  { value: 'OBRA', label: 'Obra' },
  { value: 'CONSULTORIA', label: 'Consultoria' },
  { value: 'LOCACAO', label: 'Locacao' },
  { value: 'OUTRO', label: 'Outro' },
]

interface FormData {
  area_id: string
  numero_sd: string
  abertura_sd: string
  fechamento_sd: string
  centro_custo: string
  unidade_solicitante: string
  fonte_recurso: string
  objeto: string
  detalhamento: string
  justificativa: string
  tipo_objeto: string
  projeto: string
  projeto_nao_aplica: boolean
  previsao_entrega: string
  valor_estimado: string
  valor_nao_aplica: boolean
  prazo_execucao_dias: string
  observacoes_internas: string
  fornecedor_exclusivo: boolean
  padrao_mercado: boolean
  arp_vigente: boolean
  credenciamento: boolean
  servico_especializado: boolean
  dedicacao_exclusiva: boolean
  respostas: Record<string, boolean>
}

const initialForm: FormData = {
  area_id: '',
  numero_sd: '',
  abertura_sd: '',
  fechamento_sd: '',
  centro_custo: '',
  unidade_solicitante: '',
  fonte_recurso: '',
  objeto: '',
  detalhamento: '',
  justificativa: '',
  tipo_objeto: '',
  projeto: '',
  projeto_nao_aplica: false,
  previsao_entrega: '',
  valor_estimado: '',
  valor_nao_aplica: false,
  prazo_execucao_dias: '',
  observacoes_internas: '',
  fornecedor_exclusivo: false,
  padrao_mercado: false,
  arp_vigente: false,
  credenciamento: false,
  servico_especializado: false,
  dedicacao_exclusiva: false,
  respostas: {},
}

export default function NovaRequisicaoPage() {
  const { usuario } = useAuth()
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<FormData>(initialForm)
  const [areas, setAreas] = useState<AreaRequisitante[]>([])
  const [modalidades, setModalidades] = useState<Modalidade[]>([])
  const [perguntas, setPerguntas] = useState<PerguntaClassificacao[]>([])
  const [regras, setRegras] = useState<RegraModalidade[]>([])
  const [regrasDocumentos, setRegrasDocumentos] = useState<RegraDocumento[]>([])
  const [campos, setCampos] = useState<CampoRequisicaoAdmin[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const [areasRes, modRes, pergRes, regrasRes, regrasDocRes, camposRes, configsRes] = await Promise.all([
        supabase.from('areas_requisitantes').select('*').eq('ativa', true).order('nome'),
        supabase.from('modalidades').select('*').eq('ativa', true).order('nome'),
        supabase.from('perguntas_classificacao').select('*').eq('ativa', true).order('ordem'),
        supabase.from('regras_modalidade').select('*').eq('ativa', true).order('prioridade'),
        supabase.from('regras_documentos').select('*, documentos_padrao(*)').eq('ativa', true).order('nome'),
        supabase.from('campos_requisicao_admin').select('*').eq('ativo', true).order('ordem'),
        supabase.from('configuracoes_sistema').select('*'),
      ])

      if (areasRes.data) setAreas(areasRes.data as AreaRequisitante[])
      if (modRes.data) setModalidades(modRes.data as Modalidade[])
      if (pergRes.data) setPerguntas(pergRes.data as PerguntaClassificacao[])
      if (regrasRes.data) setRegras(regrasRes.data as RegraModalidade[])
      if (regrasDocRes.data) setRegrasDocumentos(regrasDocRes.data as unknown as RegraDocumento[])
      if (camposRes.data) setCampos(camposRes.data as CampoRequisicaoAdmin[])
      if (configsRes.data) {
        const configs = configsRes.data as ConfiguracaoSistema[]
        const aberturaPadrao = getConfigScalar(configs, 'abertura_sd_padrao')
        const fechamentoPadrao = getConfigScalar(configs, 'fechamento_sd_padrao')
        setForm((prev) => ({
          ...prev,
          abertura_sd: prev.abertura_sd || (typeof aberturaPadrao === 'string' ? aberturaPadrao.slice(0, 10) : ''),
          fechamento_sd: prev.fechamento_sd || (typeof fechamentoPadrao === 'string' ? fechamentoPadrao.slice(0, 10) : ''),
        }))
      }

      setLoading(false)
    }

    load()
  }, [])

  const modalidade = useMemo(
    () =>
      resolveModalidadeDaRequisicao(
        {
          tipo_objeto: form.tipo_objeto,
          fornecedor_exclusivo: form.fornecedor_exclusivo,
          arp_vigente: form.arp_vigente,
          credenciamento: form.credenciamento,
          servico_especializado: form.servico_especializado,
          dedicacao_exclusiva: form.dedicacao_exclusiva,
          valor_estimado: form.valor_nao_aplica ? null : Number(form.valor_estimado || 0),
          objeto: form.objeto,
        },
        regras,
        modalidades
      ),
    [form, modalidades, regras]
  )

  const documentosObrigatorios = useMemo(
    () =>
      resolveDocumentosObrigatorios(
        {
          modalidade_final_id: modalidade?.id || null,
          valor_estimado: form.valor_nao_aplica ? null : Number(form.valor_estimado || 0),
        },
        regrasDocumentos
      ).documentos,
    [form.valor_estimado, form.valor_nao_aplica, modalidade?.id, regrasDocumentos]
  )

  const label = (key: string, fallback: string) => getCampoLabel(campos, key, fallback)
  const visible = (key: string, fallback = true) => getCampoVisible(campos, key, fallback)
  const required = (key: string, fallback = false) => getCampoRequired(campos, key, fallback)
  const placeholder = (key: string, fallback?: string) => getCampoPlaceholder(campos, key, fallback)

  function updateField(field: keyof FormData, value: unknown) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  function validateCurrentStep() {
    if (step !== 1) return true
    const nextErrors: Record<string, string> = {}
    const checks = [
      ['area_id', form.area_id, true],
      ['objeto', form.objeto.trim(), true],
      ['detalhamento', form.detalhamento.trim(), true],
      ['justificativa', form.justificativa.trim(), true],
      ['tipo_objeto', form.tipo_objeto, true],
      ['previsao_entrega', form.previsao_entrega, true],
    ] as const

    checks.forEach(([key, value, fallback]) => {
      if (required(key, fallback) && !value) nextErrors[key] = `Preencha ${label(key, key)}.`
    })

    if (!form.valor_nao_aplica && required('valor_estimado', false) && !form.valor_estimado) {
      nextErrors.valor_estimado = `Preencha ${label('valor_estimado', 'Valor estimado')}.`
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function handleSubmit() {
    if (!usuario) return
    setSubmitting(true)

    const response = await fetch('/api/requisicoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requisitante_id: usuario.id,
        area_id: form.area_id,
        numero_sd: form.numero_sd || null,
        abertura_sd: form.abertura_sd || null,
        fechamento_sd: form.fechamento_sd || null,
        centro_custo: form.centro_custo || null,
        unidade_solicitante: form.unidade_solicitante || null,
        fonte_recurso: form.fonte_recurso || null,
        objeto: form.objeto,
        detalhamento: form.detalhamento,
        justificativa: form.justificativa,
        tipo_objeto: form.tipo_objeto,
        projeto: form.projeto_nao_aplica ? null : form.projeto,
        projeto_nao_aplica: form.projeto_nao_aplica,
        previsao_entrega: form.previsao_entrega,
        valor_estimado: form.valor_nao_aplica ? null : Number(form.valor_estimado || 0),
        valor_nao_aplica: form.valor_nao_aplica,
        prazo_execucao_dias: form.prazo_execucao_dias ? Number(form.prazo_execucao_dias) : null,
        observacoes_internas: form.observacoes_internas || null,
        fornecedor_exclusivo: form.fornecedor_exclusivo,
        padrao_mercado: form.padrao_mercado,
        arp_vigente: form.arp_vigente,
        credenciamento: form.credenciamento,
        servico_especializado: form.servico_especializado,
        dedicacao_exclusiva: form.dedicacao_exclusiva,
        respostas: Object.entries(form.respostas).map(([pergunta_id, resposta]) => ({ pergunta_id, resposta })),
      }),
    })

    const result = await response.json()
    if (!response.ok) {
      alert(result.error || 'Nao foi possivel criar a requisicao.')
      setSubmitting(false)
      return
    }

    router.push(`/requisicoes/${result.data.id}`)
  }

  return (
    <div>
      <Header title="Nova requisicao" subtitle="Campos, documentos e rota definidos pelo banco" />

      <div className="p-8 space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-amber-200 bg-gradient-to-br from-white via-amber-50 to-orange-50 p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-amber-600/70">Janela SD</p>
            <h2 className="mt-2 text-2xl font-bold text-amber-950">Abertura de demandas com roteamento e snapshot</h2>
            <p className="mt-2 text-sm text-amber-700/80">Os novos processos usam as datas SD parametrizadas pelo admin.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-3xl border border-amber-200 bg-white p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-amber-500">Abertura SD</p>
              <p className="mt-2 font-semibold text-amber-900">{form.abertura_sd || '--'}</p>
            </div>
            <div className="rounded-3xl border border-amber-200 bg-white p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-amber-500">Fechamento SD</p>
              <p className="mt-2 font-semibold text-amber-900">{form.fechamento_sd || '--'}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2">
          {STEPS.map((item, index) => (
            <div key={item.id} className="flex items-center">
              <button
                onClick={() => {
                  if (item.id < step || validateCurrentStep()) setStep(item.id)
                }}
                className={cn(
                  'flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold transition-all',
                  step === item.id ? 'bg-gradient-to-r from-orange-500 to-amber-700 text-white' : step > item.id ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-50 text-amber-500'
                )}
              >
                {step > item.id ? <Check size={16} /> : <item.icon size={16} />}
                <span className="hidden md:inline">{item.name}</span>
              </button>
              {index < STEPS.length - 1 && <div className={cn('mx-2 h-0.5 w-8', step > item.id ? 'bg-emerald-300' : 'bg-amber-200')} />}
            </div>
          ))}
        </div>

        {loading ? (
          <Card>
            <CardContent className="py-16 text-center text-sm text-amber-500">Carregando configuracoes...</CardContent>
          </Card>
        ) : null}

        {!loading && step === 1 && (
          <Card>
            <CardHeader><CardTitle>Dados basicos</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Select id="area_id" label={label('area_id', 'Area requisitante')} placeholder="Selecione a area..." options={areas.map((area) => ({ value: area.id, label: `${area.sigla ? `${area.sigla} - ` : ''}${area.nome}` }))} value={form.area_id} onChange={(event) => updateField('area_id', event.target.value)} error={errors.area_id} required={required('area_id', true)} />
                {visible('numero_sd') && <Input id="numero_sd" label={label('numero_sd', 'Numero SD')} placeholder={placeholder('numero_sd', 'Ex.: SD-2026-0001')} value={form.numero_sd} onChange={(event) => updateField('numero_sd', event.target.value)} />}
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
                <Input id="abertura_sd" type="date" label={label('abertura_sd', 'Abertura SD')} value={form.abertura_sd} onChange={(event) => updateField('abertura_sd', event.target.value)} />
                <Input id="fechamento_sd" type="date" label={label('fechamento_sd', 'Fechamento SD')} value={form.fechamento_sd} onChange={(event) => updateField('fechamento_sd', event.target.value)} />
                <Input id="previsao_entrega" type="date" label={label('previsao_entrega', 'Previsao de entrega')} value={form.previsao_entrega} onChange={(event) => updateField('previsao_entrega', event.target.value)} error={errors.previsao_entrega} required={required('previsao_entrega', true)} />
                <Select id="tipo_objeto" label={label('tipo_objeto', 'Tipo de objeto')} placeholder="Selecione..." options={TIPOS_OBJETO} value={form.tipo_objeto} onChange={(event) => updateField('tipo_objeto', event.target.value)} error={errors.tipo_objeto} required={required('tipo_objeto', true)} />
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {visible('centro_custo') && <Input id="centro_custo" label={label('centro_custo', 'Centro de custo')} value={form.centro_custo} onChange={(event) => updateField('centro_custo', event.target.value)} />}
                {visible('unidade_solicitante') && <Input id="unidade_solicitante" label={label('unidade_solicitante', 'Unidade solicitante')} value={form.unidade_solicitante} onChange={(event) => updateField('unidade_solicitante', event.target.value)} />}
                {visible('fonte_recurso') && <Input id="fonte_recurso" label={label('fonte_recurso', 'Fonte de recurso')} value={form.fonte_recurso} onChange={(event) => updateField('fonte_recurso', event.target.value)} />}
              </div>

              <Input id="objeto" label={label('objeto', 'Objeto')} value={form.objeto} onChange={(event) => updateField('objeto', event.target.value)} error={errors.objeto} placeholder={placeholder('objeto', 'Descreva o objeto')} required={required('objeto', true)} />
              <Textarea id="detalhamento" label={label('detalhamento', 'Detalhamento')} value={form.detalhamento} onChange={(event) => updateField('detalhamento', event.target.value)} error={errors.detalhamento} required={required('detalhamento', true)} />
              <Textarea id="justificativa" label={label('justificativa', 'Justificativa')} value={form.justificativa} onChange={(event) => updateField('justificativa', event.target.value)} error={errors.justificativa} required={required('justificativa', true)} />

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <Input id="projeto" label={label('projeto', 'Projeto')} value={form.projeto} onChange={(event) => updateField('projeto', event.target.value)} disabled={form.projeto_nao_aplica} />
                  <label className="mt-2 flex items-center gap-2 text-xs text-amber-600">
                    <input type="checkbox" checked={form.projeto_nao_aplica} onChange={(event) => updateField('projeto_nao_aplica', event.target.checked)} className="rounded border-amber-300 text-amber-600" />
                    Projeto nao se aplica
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <Input id="valor_estimado" type="number" step="0.01" min="0" label={label('valor_estimado', 'Valor estimado')} value={form.valor_estimado} onChange={(event) => updateField('valor_estimado', event.target.value)} disabled={form.valor_nao_aplica} error={errors.valor_estimado} />
                    <label className="mt-2 flex items-center gap-2 text-xs text-amber-600">
                      <input type="checkbox" checked={form.valor_nao_aplica} onChange={(event) => updateField('valor_nao_aplica', event.target.checked)} className="rounded border-amber-300 text-amber-600" />
                      Valor nao se aplica
                    </label>
                  </div>
                  {visible('prazo_execucao_dias') && <Input id="prazo_execucao_dias" type="number" min="0" label="Prazo de execucao (dias)" value={form.prazo_execucao_dias} onChange={(event) => updateField('prazo_execucao_dias', event.target.value)} />}
                </div>
              </div>

              {visible('observacoes_internas') && <Textarea id="observacoes_internas" label={label('observacoes_internas', 'Observacoes internas')} value={form.observacoes_internas} onChange={(event) => updateField('observacoes_internas', event.target.value)} />}
            </CardContent>
          </Card>
        )}

        {!loading && step === 2 && (
          <Card>
            <CardHeader><CardTitle>Classificacao</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  ['fornecedor_exclusivo', 'Fornecedor exclusivo?'],
                  ['padrao_mercado', 'Produto ou servico padrao?'],
                  ['arp_vigente', 'Existe ARP vigente?'],
                  ['credenciamento', 'Trata-se de credenciamento?'],
                  ['servico_especializado', 'Servico tecnico especializado?'],
                  ['dedicacao_exclusiva', 'Dedicacao exclusiva de mao de obra?'],
                ].map(([key, text]) => (
                  <label key={key} className={cn('rounded-2xl border-2 p-4 transition-all', form[key as keyof FormData] ? 'border-amber-400 bg-amber-50' : 'border-amber-100 bg-white')}>
                    <div className="flex items-center gap-3">
                      <input type="checkbox" checked={Boolean(form[key as keyof FormData])} onChange={(event) => updateField(key as keyof FormData, event.target.checked)} className="rounded border-amber-300 text-amber-600" />
                      <span className="text-sm font-semibold text-amber-900">{text}</span>
                    </div>
                  </label>
                ))}
              </div>

              {perguntas.length > 0 && (
                <div className="space-y-3 border-t border-amber-100 pt-4">
                  {perguntas.map((pergunta) => (
                    <label key={pergunta.id} className="flex items-start gap-3 rounded-2xl border border-amber-100 p-4">
                      <input type="checkbox" checked={form.respostas[pergunta.id] || false} onChange={(event) => setForm((prev) => ({ ...prev, respostas: { ...prev.respostas, [pergunta.id]: event.target.checked } }))} className="mt-1 rounded border-amber-300 text-amber-600" />
                      <div>
                        <p className="text-sm font-semibold text-amber-900">{pergunta.texto}</p>
                        {pergunta.descricao_ajuda && <p className="text-xs text-amber-500">{pergunta.descricao_ajuda}</p>}
                      </div>
                    </label>
                  ))}
                </div>
              )}

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5">
                  <div className="flex items-center gap-2 text-amber-600"><AlertCircle size={18} /><span className="text-xs uppercase tracking-[0.25em]">Modalidade sugerida</span></div>
                  <p className="mt-3 text-2xl font-bold text-amber-950">{modalidade?.nome || 'Aguardando dados suficientes'}</p>
                  <p className="mt-1 text-sm text-amber-700/80">{modalidade ? `Rota prevista: ${modalidade.tipo_rota === 'NEGOCIACAO_DIRETA' ? 'Negociacao direta' : 'Licitacao'}` : 'Preencha classificacao, objeto e valor para calcular a modalidade.'}</p>
                </div>
                <div className="rounded-3xl border border-amber-200 bg-stone-950 p-5 text-white">
                  <p className="text-xs uppercase tracking-[0.25em] text-amber-300">Janela SD</p>
                  <p className="mt-3 text-sm">Abertura: {form.abertura_sd || '--'}</p>
                  <p className="mt-1 text-sm">Fechamento: {form.fechamento_sd || '--'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {!loading && step === 3 && (
          <Card>
            <CardHeader><CardTitle>Documentos obrigatorios</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              {documentosObrigatorios.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-amber-200 bg-amber-50/70 p-10 text-center text-sm text-amber-700">Nenhuma regra de documentos aplicada para os criterios atuais.</div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {documentosObrigatorios.map((documento) => (
                    <div key={documento.id} className="rounded-3xl border border-amber-200 bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-amber-950">{documento.nome}</p>
                          <p className="text-xs text-amber-500">{documento.tipo || 'Tipo livre'}</p>
                        </div>
                        <Badge variant={documento.obrigatorio ? 'warning' : 'default'}>{documento.obrigatorio ? 'Obrigatorio' : 'Opcional'}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="rounded-3xl border border-dashed border-amber-200 bg-white p-10 text-center">
                <Upload size={40} className="mx-auto text-amber-300" />
                <p className="mt-3 text-sm font-semibold text-amber-800">Area preparada para anexos e versionamento</p>
              </div>
            </CardContent>
          </Card>
        )}

        {!loading && step === 4 && (
          <Card>
            <CardHeader><CardTitle>Revisao final</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                  <p><span className="text-amber-500">Area:</span> {areas.find((area) => area.id === form.area_id)?.nome || '--'}</p>
                  <p><span className="text-amber-500">Numero SD:</span> {form.numero_sd || '--'}</p>
                  <p><span className="text-amber-500">Abertura SD:</span> {form.abertura_sd || '--'}</p>
                  <p><span className="text-amber-500">Fechamento SD:</span> {form.fechamento_sd || '--'}</p>
                  <p><span className="text-amber-500">Valor:</span> {form.valor_nao_aplica ? 'Nao se aplica' : formatCurrency(Number(form.valor_estimado || 0))}</p>
                </div>
                <div className="rounded-3xl border border-amber-200 bg-stone-950 p-5 text-sm text-white">
                  <p className="text-xs uppercase tracking-[0.25em] text-amber-300">Roteamento</p>
                  <p className="mt-3 text-xl font-bold">{modalidade?.nome || 'Sem modalidade definida'}</p>
                  <p className="mt-2 text-amber-100/80">{modalidade ? modalidade.tipo_rota === 'NEGOCIACAO_DIRETA' ? 'Compradores + Contratos, depois Chefia de Compra Direta.' : 'Compradores + Contratos, depois Chefia de Licitacao.' : 'A configuracao do fluxo sera resolvida no envio.'}</p>
                </div>
              </div>
              <div className="rounded-3xl border border-amber-200 bg-[linear-gradient(135deg,rgba(251,191,36,0.14),rgba(249,115,22,0.08),rgba(255,255,255,0.94))] p-5">
                <p className="text-sm font-semibold text-amber-900">O envio gera snapshot da configuracao, documentos obrigatorios e rota ativa para manter auditoria e rastreabilidade.</p>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => setStep((prev) => Math.max(1, prev - 1))} disabled={step === 1 || loading}>
            <ChevronLeft size={18} />
            Voltar
          </Button>
          {step < 4 ? (
            <Button onClick={() => validateCurrentStep() && setStep((prev) => Math.min(4, prev + 1))} disabled={loading}>
              Proximo
              <ChevronRight size={18} />
            </Button>
          ) : (
            <Button onClick={handleSubmit} loading={submitting} size="lg" disabled={loading}>
              <Send size={18} />
              Enviar requisicao
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
