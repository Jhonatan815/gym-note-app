import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/common/components/Button'
import { StatusMessage } from '@/common/components/StatusMessage'
import { hasDirty, resetDirty } from '@/common/lib/dirty-state'
import { useSignOut } from '@/features/auth/hooks/useSignOut'

export function SignOutButton() {
  const [isConfirming, setIsConfirming] = useState(false)
  const signOut = useSignOut()
  const navigate = useNavigate()

  function finishSignOut() {
    resetDirty()
    navigate('/login', { replace: true })
  }

  function handleSignOut() {
    if (hasDirty()) {
      setIsConfirming(true)
      return
    }

    signOut.mutate(undefined, { onSettled: finishSignOut })
  }

  function handleConfirm() {
    setIsConfirming(false)
    signOut.mutate(undefined, { onSettled: finishSignOut })
  }

  if (isConfirming) {
    return (
      <div
        role="alertdialog"
        aria-labelledby="sign-out-title"
        aria-describedby="sign-out-description"
        className="flex flex-col gap-3 rounded-card border border-border bg-surface-muted p-4"
      >
        <div>
          <p id="sign-out-title" className="font-semibold text-content">
            Tienes cambios sin guardar
          </p>
          <p id="sign-out-description" className="text-sm text-content-muted">
            Si cierras sesión se perderán los pesos que no hayas guardado.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="danger" onClick={handleConfirm}>
            Descartar y salir
          </Button>
          <Button variant="secondary" onClick={() => setIsConfirming(false)}>
            Cancelar
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        variant="ghost"
        onClick={handleSignOut}
        isLoading={signOut.isPending}
      >
        {signOut.isPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </Button>
      {signOut.error ? (
        <StatusMessage tone="error">
          No se pudo cerrar sesión. Inténtalo de nuevo.
        </StatusMessage>
      ) : null}
    </div>
  )
}
