'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { KpiCardFlat } from '@/components/ui/kpi-card'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase'
import { ArrowRight, BookOpen, Database, FileCheck, FileSpreadsheet, GitBranch, HelpCircle, Settings2, Shield, SlidersHorizontal, Users } from 'lucide-react'

export default function AdminPage() {
  const { isAdmin } = useAuth()
  const [counts, setCounts] = useState({
    usuarios: 0,
    regrasModalidade: 0,
    regrasDocumentos: 0,
    perguntas: 0,
    configuracoes: 0,
    campos: 0,
    fluxos: 0,
    mapeamentos: 0,
  })

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const [u, rm, rd, p, cfg, c, f, m] = await Promise.all([
        supabase.from('usuarios').select('id', { count: 'exact', head: true }),
        supabase.from('regras_modalidade').select('id', { count: 'exact', head: true }),
        supabase.from('regras_documentos').select('id', { count: 'exact', head: true }),
        supabase.from('perguntas_classificacao').select('id', { count: 'exact', head: true }),
        supabase.from('configuracoes_sistema').select('id', { count: 'exact', head: true }),
        supabase.from('campos_requisicao_admin').select('id', { count: 'exact', head: true }),
        supabase.from('fluxos_aprovacao').select('id', { count: 'exact', head: true }),
        supabase.from('mapeamentos_colunas_externas').select('id', { count: 'exact', head: true }),
      ])

      setCounts({
        usuarios: u.count || 0,
        regrasModalidade: rm.count || 0,
        regrasDocumentos: rd.count || 0,
        perguntas: p.count || 0,
        configuracoes: cfg.count || 0,
        campos: c.count || 0,
        fluxos: f.count || 0,
        mapeamentos: m.count || 0,
      })
    }

    load()
  }, [])

  if (!isAdmin) {
    return (
      <div>
        <Header title="Acesso negado" />
        <div className="p-8 text-center">
          <Shield size={48} className="mx-auto mb-4 text-red-300" />
          <p className="font-semibold text-red-600">Apenas administradores podem acessar esta area.</p>
        </div>
      </div>
    )
  }

  const sections = [
    { title: 'Usuarios', description: 'Controle de papeis e acessos', href: '/admin/usuarios', icon: Users, count: counts.usuarios, color: 'text-blue-600 bg-blue-50' },
    { title: 'Regras de Modalidade', description: 'Criterios automaticos para modalidade', href: '/admin/regras-modalidade', icon: BookOpen, count: counts.regrasModalidade, color: 'text-amber-600 bg-amber-50' },
    { title: 'Regras de Documentos', description: 'Documentos exigidos por faixa e modalidade', href: '/admin/regras-documentos', icon: FileCheck, count: counts.regrasDocumentos, color: 'text-emerald-600 bg-emerald-50' },
    { title: 'Perguntas', description: 'Questionario complementar da classificacao', href: '/admin/perguntas', icon: HelpCircle, count: counts.perguntas, color: 'text-violet-600 bg-violet-50' },
    { title: 'Configuracoes', description: 'Datas SD e parametros globais do sistema', href: '/admin/configuracoes', icon: SlidersHorizontal, count: counts.configuracoes, color: 'text-rose-600 bg-rose-50' },
    { title: 'Campos', description: 'Todos os campos editaveis pelo admin', href: '/admin/campos', icon: Settings2, count: counts.campos, color: 'text-orange-600 bg-orange-50' },
    { title: 'Roteamento', description: 'Fluxos, etapas e status de aprovacao', href: '/admin/roteamento', icon: GitBranch, count: counts.fluxos, color: 'text-stone-700 bg-stone-100' },
    { title: 'Mapeamentos', description: 'Colunas de Excel e integracoes externas', href: '/admin/mapeamentos', icon: FileSpreadsheet, count: counts.mapeamentos, color: 'text-teal-600 bg-teal-50' },
  ]

  return (
    <div>
      <Header title="Painel administrativo" subtitle="Configuracao completa sem codigo para campos, regras, rota e importacao" />

      <div className="p-8 space-y-8 animate-fade-in">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3 xl:grid-cols-7">
          <KpiCardFlat title="Usuarios" value={counts.usuarios} icon={<Users size={22} />} />
          <KpiCardFlat title="Modalidade" value={counts.regrasModalidade} icon={<BookOpen size={22} />} />
          <KpiCardFlat title="Documentos" value={counts.regrasDocumentos} icon={<FileCheck size={22} />} />
          <KpiCardFlat title="Perguntas" value={counts.perguntas} icon={<HelpCircle size={22} />} />
          <KpiCardFlat title="Configs" value={counts.configuracoes} icon={<SlidersHorizontal size={22} />} />
          <KpiCardFlat title="Campos" value={counts.campos} icon={<Settings2 size={22} />} />
          <KpiCardFlat title="Mapeamentos" value={counts.mapeamentos} icon={<FileSpreadsheet size={22} />} />
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {sections.map((section) => (
            <Link key={section.href} href={section.href}>
              <Card hover className="h-full">
                <CardContent className="flex items-center gap-5 p-6">
                  <div className={`rounded-2xl p-4 ${section.color}`}>
                    <section.icon size={28} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-bold text-amber-900">{section.title}</h3>
                    <p className="mt-0.5 text-sm text-amber-500">{section.description}</p>
                    <p className="mt-1 text-xs text-amber-400">{section.count} registros</p>
                  </div>
                  <ArrowRight size={20} className="text-amber-300" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database size={18} />
              Informacoes do sistema
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-xs font-semibold uppercase text-amber-500">Banco</p>
                <p className="mt-0.5 font-bold text-amber-900">Supabase PostgreSQL</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-xs font-semibold uppercase text-amber-500">Frontend</p>
                <p className="mt-0.5 font-bold text-amber-900">Next.js</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-xs font-semibold uppercase text-amber-500">Deploy</p>
                <p className="mt-0.5 font-bold text-amber-900">Vercel</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-xs font-semibold uppercase text-amber-500">Escopo</p>
                <p className="mt-0.5 font-bold text-amber-900">Campos + Fluxo + Importacao</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
