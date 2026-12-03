import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/common/supabase/client'
import type {
  AuthCredentials,
  AuthErrorCode,
  AuthSession,
} from '@/features/auth/types/auth'
import { AuthError } from '@/features/auth/types/auth'

function toAuthSession(session: Session | null): AuthSession | null {
  if (!session) {
    return null
  }

  return {
    user: {
      id: session.user.id,
      email: session.user.email ?? '',
    },
  }
}

function mapAuthError(error: {
  message?: string | undefined
  status?: number | undefined
}): AuthError {
  const message = error.message?.toLowerCase() ?? ''

  let code: AuthErrorCode = 'unknown'

  if (
    message.includes('invalid login credentials') ||
    message.includes('invalid credentials') ||
    error.status === 400
  ) {
    code = 'invalid_credentials'
  } else if (
    message.includes('network') ||
    message.includes('fetch') ||
    message.includes('failed to fetch')
  ) {
    code = 'network'
  }

  if (code === 'invalid_credentials') {
    return new AuthError(code, 'Email o contraseña incorrectos')
  }

  if (code === 'network') {
    return new AuthError(
      code,
      'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.',
    )
  }

  return new AuthError(
    code,
    'No se pudo iniciar sesión. Inténtalo de nuevo.',
  )
}

export async function getSession(): Promise<AuthSession | null> {
  const { data, error } = await supabase.auth.getSession()

  if (error) {
    throw mapAuthError(error)
  }

  return toAuthSession(data.session)
}

export async function signInWithPassword(
  credentials: AuthCredentials,
): Promise<AuthSession> {
  const { data, error } = await supabase.auth.signInWithPassword(credentials)

  if (error) {
    throw mapAuthError(error)
  }

  const session = toAuthSession(data.session)

  if (!session) {
    throw new AuthError(
      'unknown',
      'No se pudo iniciar sesión. Inténtalo de nuevo.',
    )
  }

  return session
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()

  if (error) {
    throw mapAuthError(error)
  }
}

export function subscribeToAuthChanges(
  listener: (session: AuthSession | null) => void,
): () => void {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    listener(toAuthSession(session))
  })

  return () => {
    subscription.unsubscribe()
  }
}
