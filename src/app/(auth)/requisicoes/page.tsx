'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/header'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase'
import { formatDate, formatCurrency } from '@/lib/utils'
import { STATUS_LABELS } from '@/lib/types'
import type { Requisicao, StatusRequisicao } from '@/lib/types'
import { PlusCircle, Search, Filter, FileText, ChevronLeft, ChevronRight } from 'lucide-react'

const PAGE_SIZE = 15

export default function RequisicoesPage() {
  const [requisicoes, setRequisicoes] = useState<Requisicao[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusRequisicao | ''>('')

  useEffect(() => {
    async function load() {
      setLoading(true)
      const supabase = createClient()

      let query = supabase
        .from('requisicoes')
        .select('*, requisitante:usuarios!requisicoes_requisitante_id_fkey(nome_completo), area:areas_requisitantes!requisicoes_area_id_fkey(nome, sigla)', { count: 'exact' })
        .order('criado_em', { ascending: false })
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

      if (statusFilter) {
        query = query.eq('status', statusFilter)
      }

      if (search) {
        query = query.or(`numero.ilike.%${search}%,objeto.ilike.%${search}%`)
      }

      const { data, count } = await query

      setRequisicoes((data as unknown as Requisicao[]) || [])
      setTotal(count || 0)
      setLoading(false)
    }

    load()
  }, [page, statusFilter, search])

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div>
      <Header title="Requisições" subtitle="Gerencie todas as requisições de contratação" />

      <div className="p-8 space-y-6 animate-fade-in">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[250px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400" />
            <input
              type="text"
              placeholder="Buscar por número ou objeto..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-amber-200 bg-white text-sm text-amber-900 placeholder:text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-amber-500" />
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as StatusRequisicao | ''); setPage(1) }}
              className="px-3 py-2.5 rounded-xl border border-amber-200 bg-white text-sm text-amber-800 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            >
              <option value="">Todos os status</option>
              {Object.entries(STATUS_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
          <Link href="/requisicoes/nova">
            <Button>
              <PlusCircle size={18} />
              Nova Requisição
            </Button>
          </Link>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-12 text-center text-amber-400 text-sm">Carregando requisições...</div>
            ) : requisicoes.length === 0 ? (
              <div className="p-12 text-center">
                <FileText size={48} className="mx-auto text-amber-200 mb-4" />
                <p className="text-amber-600 font-semibold text-lg">Nenhuma requisição encontrada</p>
                <p className="text-amber-400 text-sm mt-1">
                  {search || statusFilter ? 'Tente ajustar os filtros' : 'Crie sua primeira requisição'}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-amber-100 bg-amber-50/40">
                        <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Número</th>
                        <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Objeto</th>
                        <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Requisitante</th>
                        <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Área</th>
                        <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Status</th>
                        <th className="text-left px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Data</th>
                        <th className="text-right px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-amber-600">Valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {requisicoes.map((req, i) => (
                        <tr
                          key={req.id}
                          className="border-b border-amber-50 hover:bg-amber-50/40 transition-colors animate-fade-in"
                          style={{ animationDelay: `${i * 0.02}s` }}
                        >
                          <td className="px-6 py-3.5">
                            <Link href={`/requisicoes/${req.id}`} className="font-bold text-amber-700 hover:text-amber-900 text-sm">
                              {req.numero}
                            </Link>
                          </td>
                          <td className="px-6 py-3.5 text-sm text-amber-800 max-w-[300px] truncate">{req.objeto}</td>
                          <td className="px-6 py-3.5 text-sm text-amber-600">
                            {(req.requisitante as unknown as { nome_completo: string })?.nome_completo || '—'}
                          </td>
                          <td className="px-6 py-3.5 text-sm text-amber-600">
                            {(req.area as unknown as { sigla: string })?.sigla || '—'}
                          </td>
                          <td className="px-6 py-3.5">
                            <StatusBadge status={req.status} />
                          </td>
                          <td className="px-6 py-3.5 text-sm text-amber-500">{formatDate(req.data_criacao)}</td>
                          <td className="px-6 py-3.5 text-sm font-semibold text-amber-800 text-right">
                            {req.valor_nao_aplica ? 'N/A' : formatCurrency(req.valor_estimado)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-6 py-4 border-t border-amber-100">
                    <p className="text-xs text-amber-500">
                      {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, total)} de {total}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page <= 1}
                        className="p-2 rounded-lg text-amber-600 hover:bg-amber-50 disabled:opacity-30 transition-colors"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <span className="text-sm font-semibold text-amber-800">{page}/{totalPages}</span>
                      <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page >= totalPages}
                        className="p-2 rounded-lg text-amber-600 hover:bg-amber-50 disabled:opacity-30 transition-colors"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
