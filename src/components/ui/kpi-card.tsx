import { cn } from '@/lib/utils'

interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon?: React.ReactNode
  trend?: { value: number; label: string }
  color?: 'amber' | 'emerald' | 'blue' | 'red' | 'purple'
  className?: string
}

const colorMap = {
  amber: {
    bg: 'from-amber-500 to-amber-700',
    icon: 'bg-amber-400/30 text-white',
    ring: 'ring-amber-400/20',
  },
  emerald: {
    bg: 'from-emerald-500 to-emerald-700',
    icon: 'bg-emerald-400/30 text-white',
    ring: 'ring-emerald-400/20',
  },
  blue: {
    bg: 'from-blue-500 to-blue-700',
    icon: 'bg-blue-400/30 text-white',
    ring: 'ring-blue-400/20',
  },
  red: {
    bg: 'from-red-500 to-red-700',
    icon: 'bg-red-400/30 text-white',
    ring: 'ring-red-400/20',
  },
  purple: {
    bg: 'from-purple-500 to-purple-700',
    icon: 'bg-purple-400/30 text-white',
    ring: 'ring-purple-400/20',
  },
}

export function KpiCard({ title, value, subtitle, icon, trend, color = 'amber', className }: KpiCardProps) {
  const colors = colorMap[color]

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-lg',
        colors.bg,
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-white/70">{title}</p>
          <p className="text-3xl font-extrabold">{value}</p>
          {subtitle && <p className="text-xs text-white/60">{subtitle}</p>}
          {trend && (
            <div className="flex items-center gap-1 mt-1">
              <span className={cn('text-xs font-bold', trend.value >= 0 ? 'text-emerald-200' : 'text-red-200')}>
                {trend.value >= 0 ? '+' : ''}{trend.value}%
              </span>
              <span className="text-xs text-white/50">{trend.label}</span>
            </div>
          )}
        </div>
        {icon && (
          <div className={cn('rounded-xl p-2.5', colors.icon)}>
            {icon}
          </div>
        )}
      </div>
      {/* Decorative circles */}
      <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/5" />
      <div className="absolute -right-2 -bottom-6 h-16 w-16 rounded-full bg-white/5" />
    </div>
  )
}

export function KpiCardFlat({ title, value, subtitle, icon, className }: KpiCardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-amber-100/60 p-5 shadow-sm card-hover',
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600/70">{title}</p>
          <p className="text-2xl font-extrabold text-amber-900 mt-1">{value}</p>
          {subtitle && <p className="text-xs text-amber-500 mt-0.5">{subtitle}</p>}
        </div>
        {icon && (
          <div className={cn('rounded-xl p-2.5 bg-amber-50 text-amber-600')}>
            {icon}
          </div>
        )}
      </div>
    </div>
  )
}
