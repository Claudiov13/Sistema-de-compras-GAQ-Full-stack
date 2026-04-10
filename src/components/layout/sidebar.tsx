'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth-context'
import { useNavigation } from '@/components/layout/navigation-context'
import {
  BookOpen,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileCheck,
  FileSpreadsheet,
  FileText,
  GitBranch,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Settings2,
  Shield,
  SlidersHorizontal,
  Users,
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Requisicoes', href: '/requisicoes', icon: FileText },
  { name: 'Nova Requisicao', href: '/requisicoes/nova', icon: PlusCircle },
  {
    name: 'Aprovacoes',
    href: '/aprovacoes',
    icon: CheckSquare,
    roles: ['GRUPO_COMPRADORES', 'GRUPO_CONTRATOS', 'CHEFE_COMPRA_DIRETA', 'CHEFE_LICITACAO', 'GERENTE_GAQ', 'ADMIN'] as const,
  },
]

const adminNavigation = [
  { name: 'Painel Admin', href: '/admin', icon: Shield },
  { name: 'Usuarios', href: '/admin/usuarios', icon: Users },
  { name: 'Regras Modalidade', href: '/admin/regras-modalidade', icon: BookOpen },
  { name: 'Regras Documentos', href: '/admin/regras-documentos', icon: FileCheck },
  { name: 'Perguntas', href: '/admin/perguntas', icon: HelpCircle },
  { name: 'Configuracoes', href: '/admin/configuracoes', icon: SlidersHorizontal },
  { name: 'Campos', href: '/admin/campos', icon: Settings2 },
  { name: 'Roteamento', href: '/admin/roteamento', icon: GitBranch },
  { name: 'Mapeamentos', href: '/admin/mapeamentos', icon: FileSpreadsheet },
]

export function Sidebar() {
  const pathname = usePathname()
  const { usuario, signOut, hasRole, isAdmin } = useAuth()
  const { collapsed, mobileOpen, closeMobile, toggleCollapsed } = useNavigation()
  const showLabels = !collapsed || mobileOpen

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-white/10 transition-all duration-300',
        'bg-[linear-gradient(180deg,rgba(67,28,10,0.97)_0%,rgba(33,18,10,0.98)_100%)] backdrop-blur-xl',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
        'w-[88vw] max-w-[320px] md:translate-x-0',
        collapsed ? 'md:w-[72px]' : 'md:w-64'
      )}
    >
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-lg font-extrabold text-white shadow-lg shadow-amber-500/30">
          G
        </div>
        {showLabels && (
          <div className="animate-fade-in">
            <h1 className="text-base font-bold text-white">GAQ Demandas</h1>
            <p className="text-[10px] font-medium text-amber-300/60">Fluxo, auditoria e governanca</p>
          </div>
        )}
        <button
          type="button"
          onClick={closeMobile}
          className="ml-auto rounded-xl p-2 text-amber-100/60 transition-colors hover:bg-white/5 hover:text-white md:hidden"
          aria-label="Fechar menu"
        >
          <ChevronLeft size={16} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className={cn('mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-amber-400/50', !showLabels && 'text-center')}>
          {showLabels ? 'Menu' : '...'}
        </p>
        {navigation.map((item) => {
          if (item.roles && !hasRole(...item.roles)) return null
          const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeMobile}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                active ? 'bg-amber-500/20 text-amber-300 shadow-lg shadow-amber-500/10 ring-1 ring-amber-400/15' : 'text-amber-100/70 hover:bg-white/5 hover:text-white',
                !showLabels && 'justify-center px-0'
              )}
              title={!showLabels ? item.name : undefined}
            >
              <item.icon size={20} className="shrink-0" />
              {showLabels && <span>{item.name}</span>}
            </Link>
          )
        })}

        {isAdmin && (
          <>
            <div className="my-3 border-t border-white/10" />
            <p className={cn('mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-amber-400/50', !showLabels && 'text-center')}>
              {showLabels ? 'Administracao' : '...'}
            </p>
            {adminNavigation.map((item) => {
              const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeMobile}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    active ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/15' : 'text-amber-100/70 hover:bg-white/5 hover:text-white',
                    !showLabels && 'justify-center px-0'
                  )}
                  title={!showLabels ? item.name : undefined}
                >
                  <item.icon size={20} className="shrink-0" />
                  {showLabels && <span>{item.name}</span>}
                </Link>
              )
            })}
          </>
        )}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-3">
        {usuario && showLabels && (
          <div className="flex items-center gap-3 rounded-xl bg-white/5 px-2 py-2 animate-fade-in">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/30 text-xs font-bold text-amber-300">
              {usuario.nome_completo.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{usuario.nome_completo}</p>
              <p className="truncate text-[10px] text-amber-300/60">{usuario.papel.replace(/_/g, ' ')}</p>
            </div>
          </div>
        )}
        <div className="flex items-center gap-1">
          <button
            onClick={signOut}
            className={cn(
              'flex flex-1 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-amber-100/60 transition-colors hover:bg-red-500/10 hover:text-red-300',
              !showLabels && 'justify-center'
            )}
            title="Sair"
          >
            <LogOut size={16} />
            {showLabels && 'Sair'}
          </button>
          <button
            onClick={toggleCollapsed}
            className="hidden rounded-xl p-2 text-amber-100/40 transition-colors hover:bg-white/5 hover:text-white md:inline-flex"
            title={collapsed ? 'Expandir' : 'Recolher'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
      </div>
    </aside>
  )
}
