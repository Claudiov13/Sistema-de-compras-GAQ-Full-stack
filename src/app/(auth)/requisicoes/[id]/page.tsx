'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/input'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase'
import { formatDate, formatDateTime, formatCurrency, cn } from '@/lib/utils'
import type { Requisicao, Aprovacao, Mensagem, AuditLog, Documento } from '@/lib/types'
import {
  User,
  Calendar,
  DollarSign,
  MapPin,
  FileText,
  MessageSquare,
  Clock,
  CheckCircle2,
  XCircle,
  Send,
  Upload,
  History,
  AlertTriangle,
} from 'lucide-react'

export default function RequisicaoDetailPage() {
  const params = useParams()
  const { usuario, hasRole } = useAuth()
  const [requisicao, setRequisicao] = useState<Requisicao | null>(null)
  const [aprovacoes, setAprovacoes] = useState<Aprovacao[]>([])
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [documentos, setDocumentos] = useState<Documento[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [novaMensagem, setNovaMensagem] = useState('')
  const [motivoAprovacao, setMotivoAprovacao] = useState('')
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'detalhes' | 'mensagens' | 'documentos' | 'auditoria'>('detalhes')

  const id = params.id as string

  useEffect(() => {
    async function load() {
      const supabase = createClient()

      const [reqRes, aprovRes, msgRes, docRes, auditRes] = await Promise.all([
        supabase.from('requisicoes').select(`
          *,
          requisitante:usuarios!requisicoes_requisitante_id_fkey(nome_completo, email, papel),
          area:areas_requisitantes!requisicoes_area_id_fkey(nome, sigla),
          modalidade_sugerida:modalidades!requisicoes_modalidade_sugerida_id_fkey(nome, tipo_rota),
          modalidade_final:modalidades!requisicoes_modalidade_final_id_fkey(nome, tipo_rota)
        `).eq('id', id).single(),
        supabase.from('aprovacoes').select('*, usuario:usuarios!aprovacoes_usuario_id_fkey(nome_completo, papel)').eq('requisicao_id', id).order('data_decisao', { ascending: false }),
        supabase.from('mensagens').select('*, usuario:usuarios!mensagens_usuario_id_fkey(nome_completo, papel)').eq('requisicao_id', id).order('enviado_em', { ascending: true }),
        supabase.from('documentos').select('*').eq('requisicao_id', id).order('enviado_em', { ascending: false }),
        supabase.from('audit_logs').select('*, usuario:usuarios!audit_logs_usuario_id_fkey(nome_completo)').eq('requisicao_id', id).order('criado_em', { ascending: false }),
      ])

      const reqData = (reqRes as { data?: Requisicao | null }).data
      if (reqData) setRequisicao(reqData)
      if (aprovRes.data) setAprovacoes(aprovRes.data as unknown as Aprovacao[])
      if (msgRes.data) setMensagens(msgRes.data as unknown as Mensagem[])
      if (docRes.data) setDocumentos(docRes.data as unknown as Documento[])
      if (auditRes.data) setAuditLogs(auditRes.data as unknown as AuditLog[])
      setLoading(false)
    }
    load()
  }, [id])

  const handleAprovar = async (acao: 'APROVAR' | 'RECUSAR') => {
    if (!usuario || !requisicao) return
    const response = await fetch('/api/aprovacoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requisicao_id: requisicao.id,
        usuario_id: usuario.id,
        papel: usuario.papel,
        acao,
        motivo: motivoAprovacao || null,
      }),
    })

    const result = await response.json()
    if (!response.ok) {
      alert(result.error || 'Nao foi possivel registrar a aprovacao.')
      return
    }

    window.location.reload()
  }

  const handleEnviarMensagem = async () => {
    if (!novaMensagem.trim() || !usuario || !requisicao) return
    const supabase = createClient()

    await supabase.from('mensagens').insert({
      requisicao_id: requisicao.id,
      usuario_id: usuario.id,
      papel: usuario.papel,
      conteudo: novaMensagem,
    })

    setNovaMensagem('')
    // Reload messages
    const { data } = await supabase.from('mensagens')
      .select('*, usuario:usuarios!mensagens_usuario_id_fkey(nome_completo, papel)')
      .eq('requisicao_id', requisicao.id)
      .order('enviado_em', { ascending: true })
    if (data) setMensagens(data as unknown as Mensagem[])
  }

  if (loading) {
    return (
      <div>
        <Header title="Carregando..." />
        <div className="p-8 text-center text-amber-400">Carregando requisição...</div>
      </div>
    )
  }

  if (!requisicao) {
    return (
      <div>
        <Header title="Requisição não encontrada" />
        <div className="p-8 text-center text-amber-400">A requisição solicitada não foi encontrada.</div>
      </div>
    )
  }

  const req = requisicao
  const canApprove =
    req.status === 'EM_APROVACAO'
      ? hasRole('GRUPO_COMPRADORES', 'GRUPO_CONTRATOS')
      : req.status === 'EM_APROVACAO_CHEFE_NEGOCIACAO_DIRETA'
        ? hasRole('CHEFE_COMPRA_DIRETA')
        : req.status === 'EM_APROVACAO_CHEFE_LICITACAO'
          ? hasRole('CHEFE_LICITACAO')
          : false

  const tabs = [
    { id: 'detalhes' as const, label: 'Detalhes', icon: FileText },
    { id: 'mensagens' as const, label: 'Mensagens', icon: MessageSquare, count: mensagens.length },
    { id: 'documentos' as const, label: 'Documentos', icon: Upload, count: documentos.length },
    { id: 'auditoria' as const, label: 'Auditoria', icon: History, count: auditLogs.length },
  ]

  return (
    <div>
      <Header title={`Requisição ${req.numero}`} subtitle={req.objeto} />

      <div className="p-8 space-y-6 animate-fade-in">
        {/* Status bar */}
        <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl bg-white border border-amber-100">
          <StatusBadge status={req.status} />
          <div className="flex items-center gap-2 text-sm text-amber-600">
            <Calendar size={14} />
            Criada em {formatDate(req.data_criacao)}
          </div>
          <div className="flex items-center gap-2 text-sm text-amber-600">
            <User size={14} />
            {(req.requisitante as unknown as { nome_completo: string })?.nome_completo}
          </div>
          <div className="flex items-center gap-2 text-sm text-amber-600">
            <MapPin size={14} />
            {(req.area as unknown as { sigla: string; nome: string })?.sigla}
          </div>
          {req.valor_estimado && !req.valor_nao_aplica && (
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
              <DollarSign size={14} />
              {formatCurrency(req.valor_estimado)}
            </div>
          )}
        </div>

        {/* Approval panel */}
        {canApprove && (
          <Card className="border-amber-300 bg-amber-50/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle size={20} className="text-amber-600" />
                Ação de Aprovação
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                id="motivo"
                label="Observação (opcional)"
                placeholder="Motivo da decisão..."
                value={motivoAprovacao}
                onChange={(e) => setMotivoAprovacao(e.target.value)}
              />
              <div className="flex gap-3">
                <Button onClick={() => handleAprovar('APROVAR')} className="flex-1">
                  <CheckCircle2 size={18} />
                  Aprovar
                </Button>
                <Button variant="danger" onClick={() => handleAprovar('RECUSAR')} className="flex-1">
                  <XCircle size={18} />
                  Recusar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-amber-50 rounded-xl">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all flex-1 justify-center',
                tab === t.id
                  ? 'bg-white text-amber-800 shadow-sm'
                  : 'text-amber-500 hover:text-amber-700'
              )}
            >
              <t.icon size={16} />
              {t.label}
              {t.count !== undefined && t.count > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-200 text-amber-800 text-[10px] font-bold">
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab: Detalhes */}
        {tab === 'detalhes' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle>Informações Gerais</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {([
                  ['Tipo de Objeto', req.tipo_objeto],
                  ['Projeto', req.projeto_nao_aplica ? 'N/A' : req.projeto],
                  ['Previsão de Entrega', formatDate(req.previsao_entrega)],
                  ['Valor Estimado', req.valor_nao_aplica ? 'N/A' : formatCurrency(req.valor_estimado)],
                ] as [string, string | null][]).map(([label, value]) => (
                  <div key={label} className="flex justify-between py-2 border-b border-amber-50 last:border-0">
                    <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">{label}</span>
                    <span className="text-sm font-semibold text-amber-900">{value || '—'}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Modalidade e Rota</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between py-2 border-b border-amber-50">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">Modalidade Sugerida</span>
                  <span className="text-sm font-semibold text-amber-900">
                    {(req.modalidade_sugerida as unknown as { nome: string })?.nome || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-amber-50">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">Modalidade Final</span>
                  <span className="text-sm font-bold text-amber-800">
                    {(req.modalidade_final as unknown as { nome: string })?.nome || '—'}
                  </span>
                </div>
                {req.modalidade_alterada_pela_chefia && (
                  <div className="p-3 rounded-lg bg-amber-50 text-xs text-amber-700">
                    <strong>Alterada pela chefia:</strong> {req.motivo_alteracao_modalidade}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-2">
                  {req.fornecedor_exclusivo && <Badge>Fornecedor Exclusivo</Badge>}
                  {req.padrao_mercado && <Badge>Padrão Mercado</Badge>}
                  {req.arp_vigente && <Badge>ARP Vigente</Badge>}
                  {req.credenciamento && <Badge>Credenciamento</Badge>}
                  {req.servico_especializado && <Badge>Serviço Especializado</Badge>}
                  {req.dedicacao_exclusiva && <Badge>Dedicação Exclusiva</Badge>}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Descrição</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-500 mb-1">Objeto</h4>
                  <p className="text-sm text-amber-900">{req.objeto}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-500 mb-1">Detalhamento</h4>
                  <p className="text-sm text-amber-900 whitespace-pre-wrap">{req.detalhamento}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-500 mb-1">Justificativa</h4>
                  <p className="text-sm text-amber-900 whitespace-pre-wrap">{req.justificativa}</p>
                </div>
              </CardContent>
            </Card>

            {/* Approval status */}
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Aprovações</CardTitle></CardHeader>
              <CardContent>
                {aprovacoes.length === 0 ? (
                  <p className="text-sm text-amber-400 text-center py-4">Nenhuma aprovação registrada</p>
                ) : (
                  <div className="space-y-3">
                    {aprovacoes.map((a) => (
                      <div key={a.id} className={cn(
                        'flex items-center justify-between p-3 rounded-xl border',
                        a.acao === 'APROVAR' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
                      )}>
                        <div className="flex items-center gap-3">
                          {a.acao === 'APROVAR' ? <CheckCircle2 size={18} className="text-emerald-600" /> : <XCircle size={18} className="text-red-600" />}
                          <div>
                            <p className="text-sm font-semibold">{(a.usuario as unknown as { nome_completo: string })?.nome_completo}</p>
                            <p className="text-xs text-gray-500">{a.grupo} - {formatDateTime(a.data_decisao)}</p>
                          </div>
                        </div>
                        {a.motivo && <p className="text-xs text-gray-600 max-w-xs text-right">{a.motivo}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tab: Mensagens */}
        {tab === 'mensagens' && (
          <Card>
            <CardContent className="p-0">
              <div className="h-[400px] overflow-y-auto p-6 space-y-4">
                {mensagens.length === 0 ? (
                  <p className="text-sm text-amber-400 text-center py-8">Nenhuma mensagem</p>
                ) : (
                  mensagens.map((m) => {
                    const isOwn = m.usuario_id === usuario?.id
                    return (
                      <div key={m.id} className={cn('flex', isOwn ? 'justify-end' : 'justify-start')}>
                        <div className={cn(
                          'max-w-[70%] rounded-2xl px-4 py-3',
                          isOwn ? 'bg-amber-500 text-white' : 'bg-amber-50 text-amber-900'
                        )}>
                          <p className={cn('text-xs font-semibold mb-1', isOwn ? 'text-amber-100' : 'text-amber-600')}>
                            {(m.usuario as unknown as { nome_completo: string })?.nome_completo}
                          </p>
                          <p className="text-sm">{m.conteudo}</p>
                          <p className={cn('text-[10px] mt-1', isOwn ? 'text-amber-200' : 'text-amber-400')}>
                            {formatDateTime(m.enviado_em)}
                          </p>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
              <div className="flex gap-3 p-4 border-t border-amber-100">
                <input
                  type="text"
                  placeholder="Escreva uma mensagem..."
                  value={novaMensagem}
                  onChange={(e) => setNovaMensagem(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleEnviarMensagem() }}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-amber-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                />
                <Button onClick={handleEnviarMensagem} disabled={!novaMensagem.trim()}>
                  <Send size={16} />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tab: Documentos */}
        {tab === 'documentos' && (
          <Card>
            <CardContent className="space-y-4">
              {documentos.length === 0 ? (
                <p className="text-sm text-amber-400 text-center py-8">Nenhum documento enviado</p>
              ) : (
                documentos.map((d) => (
                  <div key={d.id} className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-100">
                    <div className="flex items-center gap-3">
                      <FileText size={20} className="text-amber-500" />
                      <div>
                        <p className="text-sm font-semibold text-amber-900">{d.nome_arquivo}</p>
                        <p className="text-xs text-amber-400">v{d.versao} - {formatDateTime(d.enviado_em)}</p>
                      </div>
                    </div>
                    <Badge variant={d.versao_atual ? 'success' : 'default'}>
                      {d.versao_atual ? 'Atual' : 'Anterior'}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}

        {/* Tab: Auditoria */}
        {tab === 'auditoria' && (
          <Card>
            <CardContent>
              {auditLogs.length === 0 ? (
                <p className="text-sm text-amber-400 text-center py-8">Nenhum registro</p>
              ) : (
                <div className="space-y-3">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="flex items-start gap-3 p-3 border-b border-amber-50 last:border-0">
                      <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                        <Clock size={14} className="text-amber-600" />
                      </div>
                      <div>
                        <p className="text-sm text-amber-900">
                          <strong>{(log.usuario as unknown as { nome_completo: string })?.nome_completo}</strong>
                          {' '}{log.acao.replace(/_/g, ' ').toLowerCase()}
                        </p>
                        <p className="text-xs text-amber-400">{formatDateTime(log.criado_em)}</p>
                        {log.detalhes && (
                          <pre className="text-[10px] text-amber-500 mt-1 bg-amber-50 p-2 rounded">
                            {JSON.stringify(log.detalhes, null, 2)}
                          </pre>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
