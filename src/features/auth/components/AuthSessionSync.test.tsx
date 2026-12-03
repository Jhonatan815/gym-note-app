import { act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hasDirty, markDirty } from '@/common/lib/dirty-state'
import { renderWithProviders } from '@/common/test/render'
import { AuthSessionSync } from '@/features/auth/components/AuthSessionSync'
import { authKeys } from '@/features/auth/hooks/authKeys'
import type { AuthSession } from '@/features/auth/types/auth'

const api = vi.hoisted(() => ({
  subscribeToAuthChanges: vi.fn(),
}))

vi.mock('@/features/auth/api/authApi', () => ({
  subscribeToAuthChanges: api.subscribeToAuthChanges,
}))

const firstSession: AuthSession = {
  user: { id: 'user-1', email: 'uno@example.com' },
}
const secondSession: AuthSession = {
  user: { id: 'user-2', email: 'dos@example.com' },
}

let notify: ((session: AuthSession | null) => void) | null = null
const unsubscribe = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  notify = null
  api.subscribeToAuthChanges.mockImplementation(
    (listener: (session: AuthSession | null) => void) => {
      notify = listener
      return unsubscribe
    },
  )
})

describe('AuthSessionSync', () => {
  it('writes the received session into the cache', () => {
    const { queryClient } = renderWithProviders(<AuthSessionSync />)

    act(() => {
      notify?.(firstSession)
    })

    expect(queryClient.getQueryData(authKeys.session())).toEqual(firstSession)
  })

  it('clears the cache and dirty drafts on sign out', () => {
    const { queryClient } = renderWithProviders(<AuthSessionSync />)
    queryClient.setQueryData(['routine', 'week'], ['private'])
    markDirty('exercise-1:1')

    act(() => {
      notify?.(firstSession)
    })
    act(() => {
      notify?.(null)
    })

    expect(queryClient.getQueryData(['routine', 'week'])).toBeUndefined()
    expect(queryClient.getQueryData(authKeys.session())).toBeNull()
    expect(hasDirty()).toBe(false)
  })

  it('clears the cache when the user changes', () => {
    const { queryClient } = renderWithProviders(<AuthSessionSync />)

    act(() => {
      notify?.(firstSession)
    })
    queryClient.setQueryData(['routine', 'week'], ['private'])

    act(() => {
      notify?.(secondSession)
    })

    expect(queryClient.getQueryData(['routine', 'week'])).toBeUndefined()
    expect(queryClient.getQueryData(authKeys.session())).toEqual(secondSession)
  })

  it('unsubscribes on unmount', () => {
    const { unmount } = renderWithProviders(<AuthSessionSync />)

    unmount()

    expect(unsubscribe).toHaveBeenCalledTimes(1)
  })
})
