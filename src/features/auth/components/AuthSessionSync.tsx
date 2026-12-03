import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { resetDirty } from '@/common/lib/dirty-state'
import { subscribeToAuthChanges } from '@/features/auth/api/authApi'
import { authKeys } from '@/features/auth/hooks/authKeys'

export function AuthSessionSync() {
  const queryClient = useQueryClient()
  const previousUserId = useRef<string | null | undefined>(undefined)

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((session) => {
      const nextUserId = session?.user.id ?? null
      const previousId = previousUserId.current

      if (
        (previousId !== undefined && previousId !== nextUserId) ||
        (nextUserId === null && previousId !== null)
      ) {
        queryClient.clear()
        resetDirty()
      }

      queryClient.setQueryData(authKeys.session(), session)
      previousUserId.current = nextUserId
    })

    return unsubscribe
  }, [queryClient])

  return null
}
