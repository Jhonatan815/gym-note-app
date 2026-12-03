import type { WeekdayNumber } from '@/common/lib/date'

export type RoutineDay = {
  id: string
  dayOfWeek: WeekdayNumber
  title: string
  isRestDay: boolean
}

export type RoutineExercise = {
  id: string
  dayId: string
  name: string
  targetSets: number
  sortOrder: number
}

export type RoutineDayWithExercises = RoutineDay & {
  exercises: RoutineExercise[]
}

export type WeightLog = {
  id: string
  exerciseId: string
  setNumber: number
  weightKg: number
  loggedDate: string
}

export type WeightKey = `${string}:${number}`

export type PreviousWeight = {
  weightKg: number
  loggedDate: string
}

export type DayWeights = {
  today: Record<WeightKey, WeightLog>
  previous: Record<WeightKey, PreviousWeight>
}
