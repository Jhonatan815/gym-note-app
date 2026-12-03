import { useMutation, useQueryClient } from '@tanstack/react-query'
import { signInWithPassword } from '@/features/auth/api/authApi'
import { authKeys } from '@/features/auth/hooks/authKeys'
import type {
  AuthCredentials,
  AuthSession,
} from '@/features/auth/types/auth'

export function useSignIn() {
  const queryClient = useQueryClient()

  return useMutation<AuthSession, Error, AuthCredentials>({
    mutationFn: signInWithPassword,
    onSuccess: (session) => {
      queryClient.getQueryCache().clear()
      queryClient.setQueryData(authKeys.session(), session)
    },
  })
}
