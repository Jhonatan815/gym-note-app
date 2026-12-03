import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hasDirty, markDirty } from '@/common/lib/dirty-state'
import { createTestQueryClient } from '@/common/test/render'
import { authKeys } from '@/features/auth/hooks/authKeys'
import { useSignOut } from '@/features/auth/hooks/useSignOut'

const api = vi.hoisted(() => ({
  signOut: vi.fn(),
}))

vi.mock('@/features/auth/api/authApi', () => ({
  signOut: api.signOut,
}))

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

describe('useSignOut', () => {
  it('clears the query cache, dirty drafts and sets a null session', async () => {
    api.signOut.mockResolvedValue(undefined)
    const { queryClient, wrapper } = createWrapper()
    queryClient.setQueryData(['routine', 'week'], ['private'])
    queryClient.setQueryData(authKeys.session(), {
      user: { id: 'user-1', email: 'persona@example.com' },
    })
    markDirty('exercise-1:1')

    const { result } = renderHook(() => useSignOut(), { wrapper })

    await act(async () => {
      await result.current.mutateAsync()
    })

    expect(queryClient.getQueryData(['routine', 'week'])).toBeUndefined()
    expect(queryClient.getQueryData(authKeys.session())).toBeNull()
    expect(hasDirty()).toBe(false)
  })

  it('still clears local state when signOut fails', async () => {
    api.signOut.mockRejectedValue(new Error('sin red'))
    const { queryClient, wrapper } = createWrapper()
    queryClient.setQueryData(['routine', 'week'], ['private'])
    const clearSpy = vi.spyOn(queryClient, 'clear')
    const setQueryDataSpy = vi.spyOn(queryClient, 'setQueryData')

    const { result } = renderHook(() => useSignOut(), { wrapper })

    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toThrow('sin red')
    })

    await waitFor(() => expect(clearSpy).toHaveBeenCalledTimes(1))
    expect(setQueryDataSpy).toHaveBeenCalledWith(authKeys.session(), null)
    expect(queryClient.getQueryData(['routine', 'week'])).toBeUndefined()
  })
})
