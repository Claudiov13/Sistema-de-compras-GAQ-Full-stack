'use client'

import { createContext, useContext, useEffect, useState } from 'react'

interface NavigationContextValue {
  collapsed: boolean
  mobileOpen: boolean
  setCollapsed: (value: boolean) => void
  toggleCollapsed: () => void
  setMobileOpen: (value: boolean) => void
  closeMobile: () => void
  toggleMobile: () => void
}

const STORAGE_KEY = 'gaq-demandas.sidebar-collapsed'

const NavigationContext = createContext<NavigationContextValue | undefined>(undefined)

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === 'undefined') {
      return false
    }

    return window.localStorage.getItem(STORAGE_KEY) === 'true'
  })
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, String(collapsed))
  }, [collapsed])

  const value: NavigationContextValue = {
    collapsed,
    mobileOpen,
    setCollapsed,
    toggleCollapsed: () => setCollapsed((current) => !current),
    setMobileOpen,
    closeMobile: () => setMobileOpen(false),
    toggleMobile: () => setMobileOpen((current) => !current),
  }

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>
}

export function useNavigation() {
  const context = useContext(NavigationContext)
  if (!context) {
    throw new Error('useNavigation must be used inside NavigationProvider')
  }

  return context
}
