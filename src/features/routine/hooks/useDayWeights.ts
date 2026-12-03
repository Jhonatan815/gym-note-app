import { useQuery } from '@tanstack/react-query'
import { fetchDayWeights } from '@/features/routine/api/routineApi'
import { routineKeys } from '@/features/routine/hooks/routineKeys'
import type { DayWeights } from '@/features/routine/types/routine'

export type UseDayWeightsInput = {
  dayId: string
  exerciseIds: string[]
  date: string
  enabled: boolean
}

export function useDayWeights(input: UseDayWeightsInput) {
  return useQuery<DayWeights>({
    queryKey: routineKeys.dayWeights(input.dayId, input.date),
    queryFn: () =>
      fetchDayWeights({
        dayId: input.dayId,
        exerciseIds: input.exerciseIds,
        date: input.date,
      }),
    enabled: input.enabled && input.exerciseIds.length > 0,
  })
}
