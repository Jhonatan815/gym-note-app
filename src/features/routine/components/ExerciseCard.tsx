import type {
  DayWeights,
  RoutineExercise,
  WeightKey,
} from '@/features/routine/types/routine'
import { WeightRow } from '@/features/routine/components/WeightRow'

type ExerciseCardProps = {
  exercise: RoutineExercise
  weights: DayWeights
  date: string
  dayId: string
}

export function ExerciseCard({
  exercise,
  weights,
  date,
  dayId,
}: ExerciseCardProps) {
  const setNumbers = Array.from(
    { length: Math.max(exercise.targetSets, 0) },
    (_, index) => index + 1,
  )

  return (
    <article className="rounded-card border border-border bg-surface-muted p-4">
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="text-base font-semibold text-content">
          {exercise.name}
        </h3>
        <p className="shrink-0 text-sm text-content-muted">
          {exercise.targetSets}{' '}
          {exercise.targetSets === 1 ? 'serie' : 'series'}
        </p>
      </header>

      {setNumbers.length > 0 ? (
        <div className="mt-3 flex flex-col divide-y divide-border">
          {setNumbers.map((setNumber) => {
            const key: WeightKey = `${exercise.id}:${setNumber}`

            return (
              <WeightRow
                key={key}
                exerciseId={exercise.id}
                setNumber={setNumber}
                targetSets={exercise.targetSets}
                todayLog={weights.today[key]}
                previous={weights.previous[key]}
                dayId={dayId}
                date={date}
              />
            )
          })}
        </div>
      ) : (
        <p className="mt-3 text-sm text-content-muted">
          Este ejercicio no tiene series configuradas.
        </p>
      )}
    </article>
  )
}
