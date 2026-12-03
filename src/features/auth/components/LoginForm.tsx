import { useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/common/components/Button'
import { StatusMessage } from '@/common/components/StatusMessage'
import { TextField } from '@/common/components/TextField'
import { useSignIn } from '@/features/auth/hooks/useSignIn'

type FieldErrors = {
  email?: string
  password?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function getRedirectPath(state: unknown): string {
  if (
    typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    typeof state.from === 'string' &&
    state.from.startsWith('/')
  ) {
    return state.from
  }

  return '/routine'
}

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const signIn = useSignIn()
  const navigate = useNavigate()
  const location = useLocation()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: FieldErrors = {}
    const trimmedEmail = email.trim()

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Introduce un email válido'
    }

    if (password.length === 0) {
      nextErrors.password = 'Introduce tu contraseña'
    }

    setFieldErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    signIn.mutate(
      { email: trimmedEmail, password },
      {
        onSuccess: () => {
          navigate(getRedirectPath(location.state), { replace: true })
        },
      },
    )
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
      <TextField
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={fieldErrors.email}
      />
      <TextField
        label="Contraseña"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={fieldErrors.password}
      />
      {signIn.error ? (
        <StatusMessage tone="error">
          {signIn.error.message ||
            'No se pudo iniciar sesión. Inténtalo de nuevo.'}
        </StatusMessage>
      ) : null}
      <Button type="submit" size="lg" isLoading={signIn.isPending}>
        {signIn.isPending ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  )
}
