import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteWeightLog } from '@/features/routine/api/routineApi'
import { routineKeys } from '@/features/routine/hooks/routineKeys'

export type DeleteWeightVariables = {
  exerciseId: string
  setNumber: number
}

export function useDeleteWeight(dayId: string) {
  const queryClient = useQueryClient()

  return useMutation<void, Error, DeleteWeightVariables>({
    mutationFn: deleteWeightLog,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: routineKeys.dayWeightsRoot(dayId),
      })
    },
  })
}
