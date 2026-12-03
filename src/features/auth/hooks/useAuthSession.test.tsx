import { QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/common/test/render'
import { authKeys } from '@/features/auth/hooks/authKeys'
import { useAuthSession } from '@/features/auth/hooks/useAuthSession'

const api = vi.hoisted(() => ({
  getSession: vi.fn(),
}))

vi.mock('@/features/auth/api/authApi', () => ({
  getSession: api.getSession,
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

describe('useAuthSession', () => {
  it('uses the auth session key with infinite stale time', async () => {
    api.getSession.mockResolvedValue(session)
    const { queryClient, wrapper } = createWrapper()

    const { result } = renderHook(() => useAuthSession(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    const query = queryClient
      .getQueryCache()
      .find({ queryKey: authKeys.session() })

    expect(query?.options).toMatchObject({
      staleTime: Number.POSITIVE_INFINITY,
    })
    expect(result.current.data).toEqual(session)
  })

  it('exposes a null session', async () => {
    api.getSession.mockResolvedValue(null)
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useAuthSession(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBeNull()
  })

  it('exposes errors', async () => {
    api.getSession.mockRejectedValue(new Error('sin sesión'))
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useAuthSession(), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('sin sesión')
  })
})
