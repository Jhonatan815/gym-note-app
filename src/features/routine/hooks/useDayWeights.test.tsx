import { QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/common/test/render'
import type { DayWeights } from '@/features/routine/types/routine'
import { routineKeys } from '@/features/routine/hooks/routineKeys'
import { useDayWeights } from '@/features/routine/hooks/useDayWeights'

const api = vi.hoisted(() => ({
  fetchDayWeights: vi.fn(),
}))

vi.mock('@/features/routine/api/routineApi', () => ({
  fetchDayWeights: api.fetchDayWeights,
}))

const weights: DayWeights = {
  today: {},
  previous: {},
}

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

describe('useDayWeights', () => {
  it('queries by day and date when enabled', async () => {
    api.fetchDayWeights.mockResolvedValue(weights)
    const { queryClient, wrapper } = createWrapper()

    const { result } = renderHook(
      () =>
        useDayWeights({
          dayId: 'day-1',
          exerciseIds: ['exercise-1'],
          date: '2026-12-03',
          enabled: true,
        }),
      { wrapper },
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.fetchDayWeights).toHaveBeenCalledWith({
      dayId: 'day-1',
      exerciseIds: ['exercise-1'],
      date: '2026-12-03',
    })
    expect(
      queryClient
        .getQueryCache()
        .find({ queryKey: routineKeys.dayWeights('day-1', '2026-12-03') }),
    ).toBeDefined()
  })

  it('does not query when disabled', () => {
    const { wrapper } = createWrapper()

    const { result } = renderHook(
      () =>
        useDayWeights({
          dayId: 'day-1',
          exerciseIds: ['exercise-1'],
          date: '2026-12-03',
          enabled: false,
        }),
      { wrapper },
    )

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.fetchDayWeights).not.toHaveBeenCalled()
  })

  it('does not query without exercises', () => {
    const { wrapper } = createWrapper()

    const { result } = renderHook(
      () =>
        useDayWeights({
          dayId: 'day-1',
          exerciseIds: [],
          date: '2026-12-03',
          enabled: true,
        }),
      { wrapper },
    )

    expect(result.current.fetchStatus).toBe('idle')
    expect(api.fetchDayWeights).not.toHaveBeenCalled()
  })

  it('exposes the query error', async () => {
    api.fetchDayWeights.mockRejectedValue(new Error('sin pesos'))
    const { wrapper } = createWrapper()

    const { result } = renderHook(
      () =>
        useDayWeights({
          dayId: 'day-1',
          exerciseIds: ['exercise-1'],
          date: '2026-12-03',
          enabled: true,
        }),
      { wrapper },
    )

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('sin pesos')
  })
})
