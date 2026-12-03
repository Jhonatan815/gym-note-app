import { useMutation, useQueryClient } from '@tanstack/react-query'
import { saveWeightLog } from '@/features/routine/api/routineApi'
import { routineKeys } from '@/features/routine/hooks/routineKeys'
import type { WeightLog } from '@/features/routine/types/routine'

export type SaveWeightVariables = {
  exerciseId: string
  setNumber: number
  weightKg: number
}

export function useSaveWeight(dayId: string) {
  const queryClient = useQueryClient()

  return useMutation<WeightLog, Error, SaveWeightVariables>({
    mutationFn: saveWeightLog,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: routineKeys.dayWeightsRoot(dayId),
      })
    },
  })
}
