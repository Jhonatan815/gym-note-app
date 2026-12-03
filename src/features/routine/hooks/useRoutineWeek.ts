import { useQuery } from '@tanstack/react-query'
import { fetchRoutineWeek } from '@/features/routine/api/routineApi'
import { routineKeys } from '@/features/routine/hooks/routineKeys'

export function useRoutineWeek() {
  return useQuery({
    queryKey: routineKeys.week(),
    queryFn: fetchRoutineWeek,
  })
}
