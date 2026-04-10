import type { RegraModalidade, Requisicao } from './types'

export function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(' ')
}

export function formatCurrency(value: number | null): string {
  if (value == null) return '—'
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function formatDate(date: string | null): string {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('pt-BR')
}

export function formatDateTime(date: string | null): string {
  if (!date) return '—'
  return new Date(date).toLocaleString('pt-BR')
}

export function diasUteis(inicio: Date, fim: Date): number {
  let count = 0
  const current = new Date(inicio)
  current.setHours(0, 0, 0, 0)
  const end = new Date(fim)
  end.setHours(0, 0, 0, 0)
  while (current < end) {
    const day = current.getDay()
    if (day !== 0 && day !== 6) count++
    current.setDate(current.getDate() + 1)
  }
  return count
}

// Calcular modalidade sugerida com base nas regras
export function calcularModalidade(
  requisicao: Partial<Requisicao>,
  regras: RegraModalidade[]
): string | null {
  const regrasAtivas = regras
    .filter((r) => r.ativa)
    .sort((a, b) => a.prioridade - b.prioridade)

  for (const regra of regrasAtivas) {
    let match = true

    if (regra.tipo_objeto != null && regra.tipo_objeto !== requisicao.tipo_objeto) {
      match = false
    }
    if (regra.fornecedor_exclusivo != null && regra.fornecedor_exclusivo !== requisicao.fornecedor_exclusivo) {
      match = false
    }
    if (regra.arp_vigente != null && regra.arp_vigente !== requisicao.arp_vigente) {
      match = false
    }
    if (regra.credenciamento != null && regra.credenciamento !== requisicao.credenciamento) {
      match = false
    }
    if (regra.servico_especializado != null && regra.servico_especializado !== requisicao.servico_especializado) {
      match = false
    }
    if (regra.dedicacao_exclusiva != null && regra.dedicacao_exclusiva !== requisicao.dedicacao_exclusiva) {
      match = false
    }

    const valor = requisicao.valor_estimado ?? 0
    if (regra.valor_min != null && valor < regra.valor_min) {
      match = false
    }
    if (regra.valor_max != null && valor > regra.valor_max) {
      match = false
    }

    if (regra.palavra_chave_objeto && requisicao.objeto) {
      const keywords = regra.palavra_chave_objeto.toLowerCase().split(',').map(k => k.trim())
      const obj = requisicao.objeto.toLowerCase()
      if (!keywords.some(kw => obj.includes(kw))) {
        match = false
      }
    }

    if (match) {
      return regra.modalidade_resultante_id
    }
  }

  return null
}

// Determine routing based on modalidade
export function determinarRota(tipoRota: string): 'CHEFE_COMPRA_DIRETA' | 'CHEFE_LICITACAO' {
  return tipoRota === 'NEGOCIACAO_DIRETA' ? 'CHEFE_COMPRA_DIRETA' : 'CHEFE_LICITACAO'
}
