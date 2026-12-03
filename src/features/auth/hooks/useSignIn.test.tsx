import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/common/test/render'
import { authKeys } from '@/features/auth/hooks/authKeys'
import { useSignIn } from '@/features/auth/hooks/useSignIn'
import { AuthError } from '@/features/auth/types/auth'

const api = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
}))

vi.mock('@/features/auth/api/authApi', () => ({
  signInWithPassword: api.signInWithPassword,
}))

const session = { user: { id: 'user-1', email: 'persona@example.com' } }

function createWrapper() {
  const queryClient = createTestQueryClient()

  function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }

  return { queryClient, wrapper: Wrapper }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useSignIn', () => {
  it('clears old queries and stores the new session on success', async () => {
    api.signInWithPassword.mockResolvedValue(session)
    const { queryClient, wrapper } = createWrapper()
    queryClient.setQueryData(['routine', 'week'], ['old'])
    queryClient.setQueryData(authKeys.session(), null)

    const { result } = renderHook(() => useSignIn(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        email: 'persona@example.com',
        password: 'secreto',
      })
    })

    expect(queryClient.getQueryData(['routine', 'week'])).toBeUndefined()
    expect(queryClient.getQueryData(authKeys.session())).toEqual(session)
  })

  it('exposes an AuthError on failure', async () => {
    api.signInWithPassword.mockRejectedValue(
      new AuthError('invalid_credentials', 'Email o contraseña incorrectos'),
    )
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useSignIn(), { wrapper })

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          email: 'persona@example.com',
          password: 'mala',
        }),
      ).rejects.toBeInstanceOf(AuthError)
    })

    await waitFor(() =>
      expect(result.current.error?.message).toBe(
        'Email o contraseña incorrectos',
      ),
    )
  })
})
