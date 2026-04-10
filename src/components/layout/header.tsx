'use client'

import { useAuth } from '@/lib/auth-context'
import { useNavigation } from '@/components/layout/navigation-context'
import { Bell, Menu, Search } from 'lucide-react'

interface HeaderProps {
  title: string
  subtitle?: string
}

export function Header({ title, subtitle }: HeaderProps) {
  const { usuario } = useAuth()
  const { toggleMobile } = useNavigation()

  return (
    <header className="sticky top-0 z-30 border-b border-amber-200/60 bg-[linear-gradient(180deg,rgba(255,251,243,0.94)_0%,rgba(255,249,239,0.76)_100%)] px-4 py-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={toggleMobile}
            className="inline-flex rounded-2xl border border-amber-200 bg-white/85 p-2 text-amber-700 shadow-sm md:hidden"
            aria-label="Abrir menu"
          >
            <Menu size={18} />
          </button>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-amber-500/70">GAQ Demandas</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-amber-950">{title}</h1>
            {subtitle && <p className="mt-1 max-w-2xl text-sm text-amber-700/80">{subtitle}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1 sm:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400" />
            <input
              type="text"
              placeholder="Buscar requisicao..."
              className="w-full rounded-2xl border border-amber-200 bg-white/85 py-2.5 pl-9 pr-4 text-sm text-amber-950 placeholder:text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400/25 focus:border-amber-400"
            />
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <button className="relative rounded-2xl border border-amber-200 bg-white/85 p-2.5 text-amber-500 transition-colors hover:bg-amber-50">
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
            </button>
            <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-white/85 px-3 py-2 shadow-sm">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-amber-700 text-sm font-bold text-white shadow-lg shadow-amber-500/25">
                {usuario?.nome_completo?.charAt(0) || 'U'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-amber-950">{usuario?.nome_completo || 'Usuario'}</p>
                <p className="truncate text-[11px] uppercase tracking-[0.22em] text-amber-500/70">
                  {usuario?.papel?.replaceAll('_', ' ') || 'Perfil'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
