import type { CSSProperties } from 'react'

type SpinnerProps = {
  className?: string | undefined
  label?: string | undefined
}

export function Spinner({ className = '', label = 'Cargando…' }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-flex items-center justify-center ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5 animate-spin"
        style={
          {
            animationDuration: '700ms',
          } satisfies CSSProperties
        }
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="42 14"
        />
      </svg>
    </span>
  )
}
