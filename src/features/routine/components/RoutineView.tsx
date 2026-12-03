import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { WeekdayNumber } from '@/common/lib/date'
import { getTodayIsoDate, getWeekdayNumber } from '@/common/lib/date'
import { AuthRequiredError } from '@/common/lib/errors'
import { Button } from '@/common/components/Button'
import { Spinner } from '@/common/components/Spinner'
import { StatusMessage } from '@/common/components/StatusMessage'
import { DaySelector } from '@/features/routine/components/DaySelector'
import { ExerciseCard } from '@/features/routine/components/ExerciseCard'
import { useDayWeights } from '@/features/routine/hooks/useDayWeights'
import { useRoutineWeek } from '@/features/routine/hooks/useRoutineWeek'
import type {
  DayWeights,
  RoutineDayWithExercises,
} from '@/features/routine/types/routine'

const EMPTY_WEIGHTS: DayWeights = {
  today: {},
  previous: {},
}

const emptyDay = (dayOfWeek: WeekdayNumber): RoutineDayWithExercises => ({
  id: '',
  dayOfWeek,
  title: '',
  isRestDay: false,
  exercises: [],
})

function mergeCanonicalDays(
  data: RoutineDayWithExercises[] | undefined,
): RoutineDayWithExercises[] {
  const byDay = new Map<WeekdayNumber, RoutineDayWithExercises>()

  for (const day of data ?? []) {
    if (!byDay.has(day.dayOfWeek)) {
      byDay.set(day.dayOfWeek, day)
    }
  }

  return ([1, 2, 3, 4, 5, 6, 7] as WeekdayNumber[]).map(
    (day) => byDay.get(day) ?? emptyDay(day),
  )
}

export function RoutineView() {
  const [selectedDay, setSelectedDay] = useState<WeekdayNumber>(() =>
    getWeekdayNumber(),
  )
  const week = useRoutineWeek()
  const navigate = useNavigate()
  const today = getTodayIsoDate()
  const days = mergeCanonicalDays(week.data)
  const currentDay = days.find((day) => day.dayOfWeek === selectedDay) ?? emptyDay(selectedDay)
  const exerciseIds = currentDay.exercises.map((exercise) => exercise.id)
  const weightsQuery = useDayWeights({
    dayId: currentDay.id,
    exerciseIds,
    date: today,
    enabled:
      currentDay.id !== '' &&
      !currentDay.isRestDay &&
      currentDay.exercises.length > 0,
  })

  useEffect(() => {
    if (
      week.error instanceof AuthRequiredError ||
      weightsQuery.error instanceof AuthRequiredError
    ) {
      navigate('/login', {
        replace: true,
        state: { from: '/routine' },
      })
    }
  }, [navigate, week.error, weightsQuery.error])

  if (week.isPending) {
    return (
      <div className="flex justify-center rounded-card border border-border bg-surface-muted p-8">
        <Spinner className="text-brand-600" label="Cargando rutina…" />
      </div>
    )
  }

  if (week.isError && !(week.error instanceof AuthRequiredError)) {
    return (
      <div className="flex flex-col gap-3 rounded-card border border-border bg-surface-muted p-4">
        <StatusMessage tone="error">
          No se pudo cargar la rutina. Revisa la conexión e inténtalo de nuevo.
        </StatusMessage>
        <Button variant="secondary" onClick={() => void week.refetch()}>
          Reintentar
        </Button>
      </div>
    )
  }

  const title = currentDay.title.trim() || 'Día sin título'

  return (
    <section className="flex flex-col gap-4">
      <DaySelector
        selected={selectedDay}
        onSelect={setSelectedDay}
        days={days}
      />

      <div className="rounded-card border border-border bg-surface-muted p-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-content">{title}</h2>
          {currentDay.isRestDay ? (
            <span className="rounded-full bg-brand-500/10 px-3 py-1 text-xs font-semibold text-brand-600">
              Descanso
            </span>
          ) : null}
        </header>

        {currentDay.id === '' ? (
          <p className="mt-3 text-sm text-content-muted">
            Sin rutina configurada para este día.
          </p>
        ) : currentDay.isRestDay ? (
          <p className="mt-3 text-sm text-content-muted">
            Hoy toca descansar. No hay ejercicios ni pesos que registrar.
          </p>
        ) : currentDay.exercises.length === 0 ? (
          <p className="mt-3 text-sm text-content-muted">
            Este día no tiene ejercicios configurados.
          </p>
        ) : weightsQuery.isPending ? (
          <div className="mt-4 flex justify-center">
            <Spinner className="text-brand-600" label="Cargando pesos…" />
          </div>
        ) : weightsQuery.isError &&
          !(weightsQuery.error instanceof AuthRequiredError) ? (
          <div className="mt-3 flex flex-col gap-3">
            <StatusMessage tone="error">
              No se pudieron cargar los pesos del día.
            </StatusMessage>
            <Button
              variant="secondary"
              onClick={() => void weightsQuery.refetch()}
            >
              Reintentar
            </Button>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {currentDay.exercises.map((exercise) => (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
                weights={weightsQuery.data ?? EMPTY_WEIGHTS}
                date={today}
                dayId={currentDay.id}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
