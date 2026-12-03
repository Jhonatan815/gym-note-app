import { useQuery } from '@tanstack/react-query'
import { getSession } from '@/features/auth/api/authApi'
import { authKeys } from '@/features/auth/hooks/authKeys'

export function useAuthSession() {
  return useQuery({
    queryKey: authKeys.session(),
    queryFn: getSession,
    staleTime: Number.POSITIVE_INFINITY,
  })
}
