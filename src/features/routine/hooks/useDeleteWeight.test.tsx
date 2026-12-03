import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createTestQueryClient } from '@/common/test/render'
import { routineKeys } from '@/features/routine/hooks/routineKeys'
import { useDeleteWeight } from '@/features/routine/hooks/useDeleteWeight'

const api = vi.hoisted(() => ({
  deleteWeightLog: vi.fn(),
}))

vi.mock('@/features/routine/api/routineApi', () => ({
  deleteWeightLog: api.deleteWeightLog,
}))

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

describe('useDeleteWeight', () => {
  it('deletes and invalidates the day weight prefix', async () => {
    api.deleteWeightLog.mockResolvedValue(undefined)
    const { invalidateSpy, wrapper } = createWrapper()

    const { result } = renderHook(() => useDeleteWeight('day-1'), {
      wrapper,
    })

    await act(async () => {
      await result.current.mutateAsync({
        exerciseId: 'exercise-1',
        setNumber: 1,
      })
    })

    expect(api.deleteWeightLog).toHaveBeenCalledWith(
      {
        exerciseId: 'exercise-1',
        setNumber: 1,
      },
      expect.anything(),
    )
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: routineKeys.dayWeightsRoot('day-1'),
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it('exposes the mutation error', async () => {
    api.deleteWeightLog.mockRejectedValue(new Error('sin conexión'))
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useDeleteWeight('day-1'), {
      wrapper,
    })

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          exerciseId: 'exercise-1',
          setNumber: 1,
        }),
      ).rejects.toThrow('sin conexión')
    })

    await waitFor(() =>
      expect(result.current.error?.message).toBe('sin conexión'),
    )
  })
})
