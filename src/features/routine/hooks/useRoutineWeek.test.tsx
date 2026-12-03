import { QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/common/test/render'
import { routineKeys } from '@/features/routine/hooks/routineKeys'
import { useRoutineWeek } from '@/features/routine/hooks/useRoutineWeek'

const api = vi.hoisted(() => ({
  fetchRoutineWeek: vi.fn(),
}))

vi.mock('@/features/routine/api/routineApi', () => ({
  fetchRoutineWeek: api.fetchRoutineWeek,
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

describe('useRoutineWeek', () => {
  it('stores the week under the routine week key', async () => {
    const week = [
      {
        id: 'day-1',
        dayOfWeek: 1 as const,
        title: 'Pecho',
        isRestDay: false,
        exercises: [],
      },
    ]
    api.fetchRoutineWeek.mockResolvedValue(week)
    const { queryClient, wrapper } = createWrapper()

    const { result } = renderHook(() => useRoutineWeek(), { wrapper })

    expect(result.current.isPending).toBe(true)
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(week)
    expect(
      queryClient.getQueryCache().find({ queryKey: routineKeys.week() }),
    ).toBeDefined()
  })

  it('exposes the query error', async () => {
    api.fetchRoutineWeek.mockRejectedValue(new Error('sin rutina'))
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useRoutineWeek(), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('sin rutina')
  })
})
