import type { ButtonHTMLAttributes } from 'react'
import { Spinner } from '@/common/components/Spinner'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'md' | 'lg'

export type ButtonProps = {
  variant?: ButtonVariant | undefined
  size?: ButtonSize | undefined
  isLoading?: boolean | undefined
} & ButtonHTMLAttributes<HTMLButtonElement>

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'border-brand-600 bg-brand-600 text-white hover:bg-brand-500 focus-visible:outline-brand-600',
  secondary:
    'border-border bg-surface-muted text-content hover:bg-surface focus-visible:outline-brand-600',
  ghost:
    'border-transparent bg-transparent text-content-muted hover:bg-surface hover:text-content focus-visible:outline-brand-600',
  danger:
    'border-red-700 bg-red-700 text-white hover:bg-red-600 focus-visible:outline-red-700',
}

const sizeClasses: Record<ButtonSize, string> = {
  md: 'min-h-11 px-4 text-sm',
  lg: 'min-h-12 px-5 text-base',
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled === true || isLoading}
      aria-busy={isLoading}
      className={`inline-flex min-w-11 items-center justify-center gap-2 rounded-lg border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      {isLoading ? (
        <span aria-hidden="true">
          <Spinner className="size-4" label="Procesando…" />
        </span>
      ) : null}
      {children}
    </button>
  )
}
