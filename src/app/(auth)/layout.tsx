'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Sidebar } from '@/components/layout/sidebar'
import { NavigationProvider, useNavigation } from '@/components/layout/navigation-context'
import { cn } from '@/lib/utils'

function AuthShell({ children }: { children: React.ReactNode }) {
  const { collapsed, mobileOpen, closeMobile } = useNavigation()

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[linear-gradient(180deg,#fff9f1_0%,#fffdf8_28%,#fdf4e6_100%)]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-[-12rem] top-[-8rem] h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.28),rgba(245,158,11,0))]" />
        <div className="absolute right-[-10rem] top-[6rem] h-[24rem] w-[24rem] rounded-full bg-[radial-gradient(circle,rgba(146,64,14,0.16),rgba(146,64,14,0))]" />
        <div className="absolute bottom-[-12rem] left-[20%] h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.18),rgba(251,191,36,0))]" />
      </div>

      <Sidebar />

      {mobileOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          className="fixed inset-0 z-40 bg-stone-950/45 backdrop-blur-sm md:hidden"
          onClick={closeMobile}
        />
      )}

      <main
        className={cn(
          'relative min-h-screen transition-all duration-300',
          collapsed ? 'md:ml-[72px]' : 'md:ml-64'
        )}
      >
        {children}
      </main>
    </div>
  )
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login')
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-white to-amber-100">
        <div className="flex flex-col items-center gap-4 animate-fade-in">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white text-lg font-extrabold shadow-lg animate-pulse-amber">
            G
          </div>
          <p className="text-amber-600 text-sm">Carregando...</p>
        </div>
      </div>
    )
  }

  if (!user) return null

  return (
    <NavigationProvider>
      <AuthShell>{children}</AuthShell>
    </NavigationProvider>
  )
}
