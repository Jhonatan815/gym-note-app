import { useMutation, useQueryClient } from '@tanstack/react-query'
import { resetDirty } from '@/common/lib/dirty-state'
import { signOut } from '@/features/auth/api/authApi'
import { authKeys } from '@/features/auth/hooks/authKeys'

export function useSignOut() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, void>({
    mutationFn: signOut,
    onSettled: () => {
      resetDirty()
      queryClient.clear()
      queryClient.setQueryData(authKeys.session(), null)
    },
  })
}
