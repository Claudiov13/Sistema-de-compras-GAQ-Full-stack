import type { Metadata } from 'next'
import { Manrope, Space_Mono } from 'next/font/google'
import { AuthProvider } from '@/lib/auth-context'
import './globals.css'

const manrope = Manrope({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const spaceMono = Space_Mono({
  variable: '--font-geist-mono',
  weight: ['400', '700'],
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'GAQ Demandas - Sistema de Requisições',
  description: 'Sistema de gestão de requisições de contratação pública - SESC',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="pt-BR"
      className={`${manrope.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
