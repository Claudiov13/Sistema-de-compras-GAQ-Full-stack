'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/ui/badge'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase'
import { formatDate, formatCurrency } from '@/lib/utils'
import type { Requisicao, StatusRequisicao } from '@/lib/types'
import { CheckCircle2, XCircle, Eye, Clock } from 'lucide-react'

export default function AprovacoesPage() {
  const { usuario } = useAuth()
  const [pendentes, setPendentes] = useState<Requisicao[]>([])
  const [historico, setHistorico] = useState<Requisicao[]>([])
  const [loading, setLoading] = useState(true)
  const [actionReqId, setActionReqId] = useState<string | null>(null)
  const [motivo, setMotivo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    async function load() {
      const supabase = createClient()

      const statusFilters: StatusRequisicao[] = [
        'EM_APROVACAO',
        'EM_APROVACAO_CHEFE_NEGOCIACAO_DIRETA',
        'EM_APROVACAO_CHEFE_LICITACAO',
      ]

      const { data: pending } = await supabase
        .from('requisicoes')
        .select('*, requisitante:usuarios!requisicoes_requisitante_id_fkey(nome_completo), area:areas_requisitantes!requisicoes_area_id_fkey(nome, sigla), modalidade_final:modalidades!requisicoes_modalidade_final_id_fkey(nome)')
        .in('status', statusFilters)
        .order('criado_em', { ascending: false })

      if (pending && usuario) {
        const filtradas = (pending as unknown as Requisicao[]).filter((req) => {
          if (usuario.papel === 'ADMIN') return true
          if (req.status === 'EM_APROVACAO') {
            return usuario.papel === 'GRUPO_COMPRADORES' || usuario.papel === 'GRUPO_CONTRATOS'
          }
          if (req.status === 'EM_APROVACAO_CHEFE_NEGOCIACAO_DIRETA') {
            return usuario.papel === 'CHEFE_COMPRA_DIRETA'
          }
          if (req.status === 'EM_APROVACAO_CHEFE_LICITACAO') {
            return usuario.papel === 'CHEFE_LICITACAO'
          }
          return false
        })
        setPendentes(filtradas)
      }

      // History of my approvals
      if (usuario) {
        const { data: myApprovals } = await supabase
          .from('aprovacoes')
          .select('requisicao_id')
          .eq('usuario_id', usuario.id)

        if (myApprovals && myApprovals.length > 0) {
          const ids = myApprovals.map(a => a.requisicao_id)
          const { data: hist } = await supabase
            .from('requisicoes')
            .select('*, requisitante:usuarios!requisicoes_requisitante_id_fkey(nome_completo), area:areas_requisitantes!requisicoes_area_id_fkey(sigla)')
            .in('id', ids)
            .order('atualizado_em', { ascending: false })
            .limit(20)
          if (hist) setHistorico(hist as unknown as Requisicao[])
        }
      }

      setLoading(false)
    }
    load()
  }, [usuario])

  const handleAction = async (reqId: string, acao: 'APROVAR' | 'RECUSAR') => {
    if (!usuario) return
    setSubmitting(true)
    const response = await fetch('/api/aprovacoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requisicao_id: reqId,
        usuario_id: usuario.id,
        papel: usuario.papel,
        acao,
        motivo: motivo || null,
      }),
    })

    const result = await response.json()
    if (!response.ok) {
      alert(result.error || 'Nao foi possivel registrar a aprovacao.')
      setSubmitting(false)
      return
    }

    setActionReqId(null)
    setMotivo('')
    setSubmitting(false)
    window.location.reload()
  }

  return (
    <div>
      <Header title="Aprovações" subtitle="Revise e aprove requisições pendentes" />

      <div className="p-8 space-y-8 animate-fade-in">
        {/* Pending */}
        <div>
          <h2 className="text-lg font-bold text-amber-900 mb-4 flex items-center gap-2">
            <Clock size={20} className="text-amber-500" />
            Pendentes de Aprovação ({pendentes.length})
          </h2>

          {loading ? (
            <div className="text-center text-amber-400 py-8">Carregando...</div>
          ) : pendentes.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <CheckCircle2 size={48} className="mx-auto text-emerald-300 mb-4" />
                <p className="text-emerald-700 font-semibold">Tudo em dia!</p>
                <p className="text-emerald-500 text-sm mt-1">Nenhuma requisição pendente de aprovação</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {pendentes.map((req) => (
                <Card key={req.id} className="border-l-4 border-l-amber-400">
                  <CardContent className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <Link href={`/requisicoes/${req.id}`} className="text-base font-bold text-amber-800 hover:text-amber-600">
                            {req.numero}
                          </Link>
                          <StatusBadge status={req.status} />
                        </div>
                        <p className="text-sm text-amber-900 mb-1">{req.objeto}</p>
                        <div className="flex flex-wrap gap-4 text-xs text-amber-500">
                          <span>Requisitante: {(req.requisitante as unknown as { nome_completo: string })?.nome_completo}</span>
                          <span>Área: {(req.area as unknown as { sigla: string })?.sigla}</span>
                          <span>Data: {formatDate(req.data_criacao)}</span>
                          {req.valor_estimado && !req.valor_nao_aplica && (
                            <span className="font-semibold text-amber-700">{formatCurrency(req.valor_estimado)}</span>
                          )}
                          {req.modalidade_final && (
                            <span>Modalidade: {(req.modalidade_final as unknown as { nome: string })?.nome}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Link href={`/requisicoes/${req.id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye size={16} /> Ver
                          </Button>
                        </Link>

                        {actionReqId === req.id ? (
                          <div className="flex items-center gap-2 animate-fade-in">
                            <input
                              type="text"
                              placeholder="Motivo (opcional)..."
                              value={motivo}
                              onChange={(e) => setMotivo(e.target.value)}
                              className="w-48 px-3 py-1.5 rounded-lg border border-amber-200 text-xs"
                            />
                            <Button size="sm" onClick={() => handleAction(req.id, 'APROVAR')} loading={submitting}>
                              <CheckCircle2 size={14} /> Aprovar
                            </Button>
                            <Button variant="danger" size="sm" onClick={() => handleAction(req.id, 'RECUSAR')} loading={submitting}>
                              <XCircle size={14} /> Recusar
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setActionReqId(null)}>
                              Cancelar
                            </Button>
                          </div>
                        ) : (
                          <Button variant="secondary" size="sm" onClick={() => setActionReqId(req.id)}>
                            Avaliar
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* History */}
        {historico.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-amber-900 mb-4">Histórico de Aprovações</h2>
            <Card>
              <CardContent className="p-0">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-amber-100 bg-amber-50/40">
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Número</th>
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Objeto</th>
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historico.map((req) => (
                      <tr key={req.id} className="border-b border-amber-50 hover:bg-amber-50/30">
                        <td className="px-6 py-3">
                          <Link href={`/requisicoes/${req.id}`} className="font-bold text-amber-700 hover:text-amber-900 text-sm">{req.numero}</Link>
                        </td>
                        <td className="px-6 py-3 text-sm text-amber-800 max-w-xs truncate">{req.objeto}</td>
                        <td className="px-6 py-3"><StatusBadge status={req.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
