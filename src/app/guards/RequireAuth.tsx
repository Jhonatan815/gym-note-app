import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { Spinner } from '@/common/components/Spinner'
import { useAuthSession } from '@/features/auth/hooks/useAuthSession'

type GuardProps = {
  children: ReactNode
}

function FullPageSpinner() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-surface">
      <Spinner className="text-brand-600" label="Comprobando sesión…" />
    </main>
  )
}

export function RequireAuth({ children }: GuardProps) {
  const session = useAuthSession()

  if (session.isPending) {
    return <FullPageSpinner />
  }

  if (!session.data) {
    return <Navigate to="/login" replace />
  }

  return children
}

export function GuestOnly({ children }: GuardProps) {
  const session = useAuthSession()

  if (session.isPending) {
    return <FullPageSpinner />
  }

  if (session.data) {
    return <Navigate to="/routine" replace />
  }

  return children
}
