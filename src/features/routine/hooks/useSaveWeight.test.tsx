import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/common/test/render'
import { routineKeys } from '@/features/routine/hooks/routineKeys'
import { useSaveWeight } from '@/features/routine/hooks/useSaveWeight'
import type { WeightLog } from '@/features/routine/types/routine'

const api = vi.hoisted(() => ({
  saveWeightLog: vi.fn(),
}))

vi.mock('@/features/routine/api/routineApi', () => ({
  saveWeightLog: api.saveWeightLog,
}))

const stored: WeightLog = {
  id: 'log-1',
  exerciseId: 'exercise-1',
  setNumber: 1,
  weightKg: 42.5,
  loggedDate: '2026-12-03',
}

function createWrapper() {
  const queryClient = createTestQueryClient()
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

  function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }

  return { queryClient, invalidateSpy, wrapper: Wrapper }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useSaveWeight', () => {
  it('saves and invalidates the day weight prefix', async () => {
    api.saveWeightLog.mockResolvedValue(stored)
    const { invalidateSpy, wrapper } = createWrapper()

    const { result } = renderHook(() => useSaveWeight('day-1'), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        exerciseId: 'exercise-1',
        setNumber: 1,
        weightKg: 42.5,
      })
    })

    expect(api.saveWeightLog).toHaveBeenCalledWith(
      {
        exerciseId: 'exercise-1',
        setNumber: 1,
        weightKg: 42.5,
      },
      expect.anything(),
    )
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: routineKeys.dayWeightsRoot('day-1'),
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it('exposes the mutation error', async () => {
    api.saveWeightLog.mockRejectedValue(new Error('sin conexión'))
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useSaveWeight('day-1'), { wrapper })

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          exerciseId: 'exercise-1',
          setNumber: 1,
          weightKg: 42.5,
        }),
      ).rejects.toThrow('sin conexión')
    })

    await waitFor(() =>
      expect(result.current.error?.message).toBe('sin conexión'),
    )
  })
})
