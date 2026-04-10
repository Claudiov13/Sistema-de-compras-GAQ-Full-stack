'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await signIn(email, password)
    if (result.error) {
      setError('Email ou senha incorretos')
      setLoading(false)
    } else {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left side - decorative */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-amber-500 via-amber-600 to-amber-900">
        {/* Decorative shapes */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 h-64 w-64 rounded-full bg-white/5 blur-sm" />
          <div className="absolute bottom-32 right-16 h-80 w-80 rounded-full bg-white/5 blur-sm" />
          <div className="absolute top-1/2 left-1/3 h-48 w-48 rounded-full bg-amber-400/20" />
          {/* Mountain-like shapes */}
          <svg className="absolute bottom-0 w-full" viewBox="0 0 800 300" fill="none">
            <path d="M0 300L200 100L350 200L500 50L650 180L800 80V300H0Z" fill="rgba(255,255,255,0.05)" />
            <path d="M0 300L150 180L300 250L450 120L600 220L800 140V300H0Z" fill="rgba(255,255,255,0.03)" />
          </svg>
        </div>

        <div className="relative z-10 flex flex-col justify-center px-16">
          <div className="space-y-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 text-white text-2xl font-extrabold backdrop-blur-sm">
              G
            </div>
            <h2 className="text-4xl font-extrabold text-white leading-tight">
              GAQ Demandas
            </h2>
            <p className="text-lg text-amber-100/80 max-w-md leading-relaxed">
              Sistema integrado de gestão de requisições de contratação.
              Fluxo completo, rastreável e auditável.
            </p>
            <div className="flex gap-6 pt-4">
              {[
                { n: '100%', t: 'Digital' },
                { n: 'RBAC', t: 'Multi-perfil' },
                { n: 'Real-time', t: 'Auditoria' },
              ].map((item) => (
                <div key={item.t} className="text-center">
                  <p className="text-2xl font-extrabold text-white">{item.n}</p>
                  <p className="text-xs text-amber-200/60 mt-0.5">{item.t}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right side - login form */}
      <div className="flex-1 flex items-center justify-center px-8 bg-gradient-to-br from-amber-50/50 via-white to-amber-50/30">
        <div className="w-full max-w-md space-y-8 animate-fade-in">
          {/* Mobile logo */}
          <div className="lg:hidden text-center">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-white text-2xl font-extrabold shadow-xl shadow-amber-500/30">
              G
            </div>
            <h2 className="text-2xl font-extrabold text-amber-900 mt-3">GAQ Demandas</h2>
          </div>

          <div>
            <h3 className="text-2xl font-bold text-amber-900">Bem-vindo de volta</h3>
            <p className="text-sm text-amber-600/70 mt-1">Entre com suas credenciais para acessar o sistema</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              id="email"
              label="Email"
              type="email"
              placeholder="seu.email@sesc.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="relative">
              <Input
                id="password"
                label="Senha"
                type={showPassword ? 'text' : 'password'}
                placeholder="Digite sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-[34px] text-amber-400 hover:text-amber-600 transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium animate-fade-in">
                {error}
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Entrar
              <ArrowRight size={18} />
            </Button>
          </form>

          <p className="text-center text-xs text-amber-400">
            SESC - Departamento Nacional
          </p>
        </div>
      </div>
    </div>
  )
}
