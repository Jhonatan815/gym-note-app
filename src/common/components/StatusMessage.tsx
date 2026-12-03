import type { ReactNode } from 'react'

type StatusMessageTone = 'info' | 'success' | 'error'

type StatusMessageProps = {
  tone?: StatusMessageTone | undefined
  className?: string | undefined
  children: ReactNode
}

const toneClasses: Record<StatusMessageTone, string> = {
  info: 'border-brand-500/30 bg-brand-500/10 text-brand-600',
  success: 'border-emerald-600/30 bg-emerald-50 text-emerald-800',
  error: 'border-red-600/30 bg-red-50 text-red-800',
}

export function StatusMessage({
  tone = 'info',
  className = '',
  children,
}: StatusMessageProps) {
  const role = tone === 'error' ? 'alert' : 'status'

  return (
    <p
      role={role}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={`rounded-lg border px-3 py-2 text-sm ${toneClasses[tone]} ${className}`}
    >
      {children}
    </p>
  )
}
