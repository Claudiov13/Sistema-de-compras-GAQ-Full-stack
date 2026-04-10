'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { KpiCard } from '@/components/ui/kpi-card'
import { StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase'
import { formatDate, formatCurrency } from '@/lib/utils'
import type { Requisicao } from '@/lib/types'
import Link from 'next/link'
import {
  FileText,
  PlusCircle,
  Clock,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react'

interface DashboardStats {
  total: number
  rascunho: number
  emAprovacao: number
  aprovados: number
  emAndamento: number
  concluidos: number
  recusados: number
  cancelados: number
}

export default function DashboardPage() {
  const { usuario } = useAuth()
  const [stats, setStats] = useState<DashboardStats>({
    total: 0, rascunho: 0, emAprovacao: 0, aprovados: 0,
    emAndamento: 0, concluidos: 0, recusados: 0, cancelados: 0,
  })
  const [recentes, setRecentes] = useState<Requisicao[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      const supabase = createClient()

      // Load stats
      const { data: requisicoes } = await supabase
        .from('requisicoes')
        .select('id, status')

      if (requisicoes) {
        const s: DashboardStats = {
          total: requisicoes.length,
          rascunho: requisicoes.filter(r => r.status === 'RASCUNHO').length,
          emAprovacao: requisicoes.filter(r => r.status.startsWith('EM_APROVACAO')).length,
          aprovados: requisicoes.filter(r => r.status === 'APROVADO_COMPRADORES_CONTRATOS').length,
          emAndamento: requisicoes.filter(r => r.status === 'EM_ANDAMENTO').length,
          concluidos: requisicoes.filter(r => r.status === 'CONCLUIDO').length,
          recusados: requisicoes.filter(r => r.status === 'RECUSADO').length,
          cancelados: requisicoes.filter(r => r.status === 'CANCELADO').length,
        }
        setStats(s)
      }

      // Load recent
      const { data: recent } = await supabase
        .from('requisicoes')
        .select('*, requisitante:usuarios!requisicoes_requisitante_id_fkey(nome_completo), area:areas_requisitantes!requisicoes_area_id_fkey(nome, sigla)')
        .order('criado_em', { ascending: false })
        .limit(8)

      if (recent) setRecentes(recent as unknown as Requisicao[])
      setLoading(false)
    }

    loadData()
  }, [])

  return (
    <div>
      <Header
        title={`Olá, ${usuario?.nome_completo?.split(' ')[0] || 'Usuário'}`}
        subtitle="Aqui está o resumo das suas demandas"
      />

      <div className="p-8 space-y-8 animate-fade-in">
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <KpiCard
            title="Total Requisições"
            value={stats.total}
            subtitle="Todas as demandas registradas"
            icon={<FileText size={24} />}
            color="amber"
          />
          <KpiCard
            title="Em Aprovação"
            value={stats.emAprovacao}
            subtitle="Aguardando aprovação"
            icon={<Clock size={24} />}
            color="blue"
          />
          <KpiCard
            title="Aprovadas"
            value={stats.aprovados + stats.emAndamento}
            subtitle="Aprovadas e em andamento"
            icon={<CheckCircle2 size={24} />}
            color="emerald"
          />
          <KpiCard
            title="Concluídas"
            value={stats.concluidos}
            subtitle="Finalizadas com sucesso"
            icon={<TrendingUp size={24} />}
            color="purple"
          />
        </div>

        {/* Quick actions + status distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick actions */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Ações Rápidas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link href="/requisicoes/nova">
                <Button className="w-full justify-start" variant="primary">
                  <PlusCircle size={18} />
                  Nova Requisição
                </Button>
              </Link>
              <Link href="/requisicoes">
                <Button className="w-full justify-start" variant="secondary">
                  <FileText size={18} />
                  Ver Todas Requisições
                </Button>
              </Link>
              {usuario?.papel !== 'REQUISITANTE' && (
                <Link href="/aprovacoes">
                  <Button className="w-full justify-start" variant="outline">
                    <CheckCircle2 size={18} />
                    Pendências de Aprovação
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>

          {/* Status distribution */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Distribuição por Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {([
                  { label: 'Rascunho', value: stats.rascunho, color: 'bg-gray-400', textColor: 'text-gray-700' },
                  { label: 'Em Aprovação', value: stats.emAprovacao, color: 'bg-amber-400', textColor: 'text-amber-700' },
                  { label: 'Em Andamento', value: stats.emAndamento, color: 'bg-blue-400', textColor: 'text-blue-700' },
                  { label: 'Concluídas', value: stats.concluidos, color: 'bg-emerald-400', textColor: 'text-emerald-700' },
                  { label: 'Aprovadas', value: stats.aprovados, color: 'bg-teal-400', textColor: 'text-teal-700' },
                  { label: 'Recusadas', value: stats.recusados, color: 'bg-red-400', textColor: 'text-red-700' },
                  { label: 'Canceladas', value: stats.cancelados, color: 'bg-gray-300', textColor: 'text-gray-500' },
                ] as const).map((item) => (
                  <div key={item.label} className="flex items-center gap-3 p-3 rounded-xl bg-amber-50/50">
                    <div className={`h-3 w-3 rounded-full ${item.color}`} />
                    <div>
                      <p className="text-lg font-bold text-amber-900">{item.value}</p>
                      <p className={`text-[10px] font-semibold uppercase tracking-wide ${item.textColor}`}>{item.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent requisitions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Requisições Recentes</CardTitle>
            <Link href="/requisicoes">
              <Button variant="ghost" size="sm">
                Ver todas <ArrowRight size={14} />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 text-center text-amber-400 text-sm">Carregando...</div>
            ) : recentes.length === 0 ? (
              <div className="p-8 text-center">
                <FileText size={40} className="mx-auto text-amber-200 mb-3" />
                <p className="text-amber-600 font-medium">Nenhuma requisição encontrada</p>
                <p className="text-amber-400 text-sm mt-1">Crie sua primeira requisição para começar</p>
                <Link href="/requisicoes/nova">
                  <Button className="mt-4" size="sm">
                    <PlusCircle size={16} /> Nova Requisição
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-amber-100 bg-amber-50/40">
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Número</th>
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Objeto</th>
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Área</th>
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Status</th>
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Data</th>
                      <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentes.map((req, i) => (
                      <tr
                        key={req.id}
                        className="border-b border-amber-50 hover:bg-amber-50/40 transition-colors cursor-pointer animate-fade-in"
                        style={{ animationDelay: `${i * 0.03}s` }}
                      >
                        <td className="px-6 py-3">
                          <Link href={`/requisicoes/${req.id}`} className="font-bold text-amber-700 hover:text-amber-900 text-sm">
                            {req.numero}
                          </Link>
                        </td>
                        <td className="px-6 py-3 text-sm text-amber-800 max-w-xs truncate">{req.objeto}</td>
                        <td className="px-6 py-3 text-sm text-amber-600">
                          {(req.area as unknown as { sigla: string })?.sigla || '—'}
                        </td>
                        <td className="px-6 py-3">
                          <StatusBadge status={req.status} />
                        </td>
                        <td className="px-6 py-3 text-sm text-amber-500">{formatDate(req.data_criacao)}</td>
                        <td className="px-6 py-3 text-sm font-semibold text-amber-800">
                          {req.valor_nao_aplica ? 'N/A' : formatCurrency(req.valor_estimado)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Alert for pending approvals */}
        {stats.emAprovacao > 0 && usuario?.papel !== 'REQUISITANTE' && (
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-amber-100/60 border border-amber-200 animate-fade-in">
            <AlertTriangle size={24} className="text-amber-600 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-amber-800">
                {stats.emAprovacao} requisição(ões) aguardando sua aprovação
              </p>
              <p className="text-sm text-amber-600/70">Revise as pendências para manter o fluxo em dia</p>
            </div>
            <Link href="/aprovacoes">
              <Button variant="secondary" size="sm">
                Revisar <ArrowRight size={14} />
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
