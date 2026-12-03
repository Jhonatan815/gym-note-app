import { useId } from 'react'
import type { InputHTMLAttributes } from 'react'

export type TextFieldProps = {
  label: string
  error?: string | undefined
} & InputHTMLAttributes<HTMLInputElement>

export function TextField({
  label,
  error,
  id,
  className = '',
  ...props
}: TextFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-content">
        {label}
      </label>
      <input
        {...props}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-12 w-full rounded-lg border bg-surface-muted px-3 text-base text-content placeholder:text-content-muted/70 ${
          error ? 'border-red-600' : 'border-border'
        } ${className}`}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  )
}
