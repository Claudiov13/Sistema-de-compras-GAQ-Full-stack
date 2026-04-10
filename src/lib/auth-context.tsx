'use client'

import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { createClient } from './supabase'
import type { Usuario, PapelUsuario } from './types'
import type { User } from '@supabase/supabase-js'

interface AuthContextType {
  user: User | null
  usuario: Usuario | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (email: string, password: string, nome: string, papel: PapelUsuario) => Promise<{ error?: string }>
  signOut: () => Promise<void>
  hasRole: (...roles: PapelUsuario[]) => boolean
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchUsuario = useCallback(async (authUser: User) => {
    const { data } = await supabase
      .from('usuarios')
      .select('*')
      .eq('auth_id', authUser.id)
      .single()
    setUsuario(data)
  }, [supabase])

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const authUser = session?.user ?? null
        setUser(authUser)
        if (authUser) {
          await fetchUsuario(authUser)
        } else {
          setUsuario(null)
        }
        setLoading(false)
      }
    )
    return () => subscription.unsubscribe()
  }, [supabase, fetchUsuario])

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    return {}
  }

  const signUp = async (email: string, password: string, nome: string, papel: PapelUsuario) => {
    const { data: authData, error: authError } = await supabase.auth.signUp({ email, password })
    if (authError) return { error: authError.message }

    if (authData.user) {
      const { error: profileError } = await supabase.from('usuarios').insert({
        auth_id: authData.user.id,
        nome_completo: nome,
        email,
        papel,
        ativo: true,
      })
      if (profileError) return { error: profileError.message }
    }
    return {}
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setUsuario(null)
  }

  const hasRole = (...roles: PapelUsuario[]) => {
    if (!usuario) return false
    if (usuario.papel === 'ADMIN') return true
    return roles.includes(usuario.papel)
  }

  const isAdmin = usuario?.papel === 'ADMIN'

  return (
    <AuthContext.Provider value={{ user, usuario, loading, signIn, signUp, signOut, hasRole, isAdmin }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
