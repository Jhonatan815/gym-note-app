import type { PublicTables } from '@/common/supabase/database.types'
import { supabase } from '@/common/supabase/client'
import { getTodayIsoDate } from '@/common/lib/date'
import type { WeekdayNumber } from '@/common/lib/date'
import { AuthRequiredError } from '@/common/lib/errors'
import type {
  DayWeights,
  PreviousWeight,
  RoutineDayWithExercises,
  RoutineExercise,
  WeightKey,
  WeightLog,
} from '@/features/routine/types/routine'

type RoutineExerciseQueryRow = Pick<
  PublicTables['routine_exercises']['Row'],
  'id' | 'day_id' | 'user_id' | 'name' | 'target_sets' | 'sort_order'
>

type RoutineDayQueryRow = Pick<
  PublicTables['routine_days']['Row'],
  'id' | 'user_id' | 'day_of_week' | 'title' | 'is_rest_day'
> & {
  routine_exercises: RoutineExerciseQueryRow[] | null
}

function isWeekdayNumber(value: number): value is WeekdayNumber {
  return Number.isInteger(value) && value >= 1 && value <= 7
}

function normalizeTargetSets(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0
  }

  return Math.floor(value)
}

function normalizeSortOrder(value: number): number {
  return Number.isFinite(value) ? value : 0
}

function mapExercise(row: RoutineExerciseQueryRow): RoutineExercise {
  return {
    id: row.id,
    dayId: row.day_id,
    name: row.name,
    targetSets: normalizeTargetSets(row.target_sets),
    sortOrder: normalizeSortOrder(row.sort_order),
  }
}

function compareExercises(a: RoutineExercise, b: RoutineExercise): number {
  if (a.sortOrder !== b.sortOrder) {
    return a.sortOrder - b.sortOrder
  }

  return a.name.localeCompare(b.name, 'es')
}

function mapRoutineDay(
  row: RoutineDayQueryRow,
): RoutineDayWithExercises | null {
  const { day_of_week: dayOfWeek } = row

  if (!isWeekdayNumber(dayOfWeek)) {
    return null
  }

  return {
    id: row.id,
    dayOfWeek,
    title: row.title,
    isRestDay: row.is_rest_day,
    exercises: (row.routine_exercises ?? [])
      .map(mapExercise)
      .sort(compareExercises),
  }
}

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getSession()

  if (error) {
    throw error
  }

  const userId = data.session?.user.id

  if (!userId) {
    throw new AuthRequiredError()
  }

  return userId
}

function normalizeWeightKg(value: unknown): number {
  const normalized = Number(value)

  if (!Number.isFinite(normalized)) {
    throw new Error('Los datos de peso recibidos no son válidos')
  }

  return normalized
}

function mapWeightLog(row: PublicTables['weight_logs']['Row']): WeightLog {
  return {
    id: row.id,
    exerciseId: row.exercise_id,
    setNumber: row.set_number,
    weightKg: normalizeWeightKg(row.weight_kg),
    loggedDate: row.logged_date,
  }
}

function weightKey(exerciseId: string, setNumber: number): WeightKey {
  return `${exerciseId}:${setNumber}`
}

function hasAtMostTwoDecimals(value: number): boolean {
  const scaled = value * 100
  return Math.abs(scaled - Math.round(scaled)) < 1e-9
}

export async function fetchRoutineWeek(): Promise<
  RoutineDayWithExercises[]
> {
  const userId = await requireUserId()

  const { data, error } = await supabase
    .from('routine_days')
    .select(
      'id, user_id, day_of_week, title, is_rest_day, routine_exercises(id, day_id, user_id, name, target_sets, sort_order)',
    )
    .eq('user_id', userId)
    .order('day_of_week', { ascending: true })
    .order('sort_order', {
      referencedTable: 'routine_exercises',
      ascending: true,
    })

  if (error) {
    throw error
  }

  const rows = (data ?? []) as RoutineDayQueryRow[]

  return rows
    .map(mapRoutineDay)
    .filter((day): day is RoutineDayWithExercises => day !== null)
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
}

export async function fetchDayWeights(input: {
  dayId: string
  exerciseIds: string[]
  date: string
}): Promise<DayWeights> {
  const { exerciseIds, date } = input

  const today: Record<WeightKey, WeightLog> = {}
  const previous: Record<WeightKey, PreviousWeight> = {}

  if (exerciseIds.length === 0) {
    return { today, previous }
  }

  await requireUserId()

  const [todayResult, previousResult] = await Promise.all([
    supabase
      .from('weight_logs')
      .select('*')
      .in('exercise_id', exerciseIds)
      .eq('logged_date', date),
    supabase
      .from('weight_logs')
      .select('*')
      .in('exercise_id', exerciseIds)
      .lt('logged_date', date)
      .order('logged_date', { ascending: false }),
  ])

  if (todayResult.error) {
    throw todayResult.error
  }

  if (previousResult.error) {
    throw previousResult.error
  }

  for (const row of todayResult.data ?? []) {
    const log = mapWeightLog(row)
    today[weightKey(log.exerciseId, log.setNumber)] = log
  }

  for (const row of previousResult.data ?? []) {
    const log = mapWeightLog(row)
    const key = weightKey(log.exerciseId, log.setNumber)

    if (!previous[key]) {
      previous[key] = {
        weightKg: log.weightKg,
        loggedDate: log.loggedDate,
      }
    }
  }

  return { today, previous }
}

export async function saveWeightLog(input: {
  exerciseId: string
  setNumber: number
  weightKg: number
}): Promise<WeightLog> {
  if (!Number.isInteger(input.setNumber) || input.setNumber < 1) {
    throw new Error('El número de serie no es válido')
  }

  if (
    !Number.isFinite(input.weightKg) ||
    input.weightKg < 0 ||
    !hasAtMostTwoDecimals(input.weightKg)
  ) {
    throw new Error('El peso no es válido')
  }

  const userId = await requireUserId()
  const loggedDate = getTodayIsoDate()

  const { data, error } = await supabase
    .from('weight_logs')
    .upsert(
      {
        exercise_id: input.exerciseId,
        user_id: userId,
        set_number: input.setNumber,
        weight_kg: input.weightKg,
        logged_date: loggedDate,
      },
      { onConflict: 'exercise_id,set_number,logged_date' },
    )
    .select('*')
    .single()

  if (error) {
    throw error
  }

  return mapWeightLog(data)
}

export async function deleteWeightLog(input: {
  exerciseId: string
  setNumber: number
}): Promise<void> {
  if (!Number.isInteger(input.setNumber) || input.setNumber < 1) {
    throw new Error('El número de serie no es válido')
  }

  const userId = await requireUserId()
  const loggedDate = getTodayIsoDate()

  const { error } = await supabase
    .from('weight_logs')
    .delete()
    .eq('exercise_id', input.exerciseId)
    .eq('set_number', input.setNumber)
    .eq('logged_date', loggedDate)
    .eq('user_id', userId)

  if (error) {
    throw error
  }
}
