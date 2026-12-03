import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ExerciseCard } from '@/features/routine/components/ExerciseCard'
import type { DayWeights, RoutineExercise } from '@/features/routine/types/routine'

vi.mock('@/features/routine/components/WeightRow', () => ({
  WeightRow: ({ setNumber }: { setNumber: number }) => (
    <p>Fila {setNumber}</p>
  ),
}))

const weights: DayWeights = {
  today: {},
  previous: {},
}

function renderCard(exercise: RoutineExercise) {
  return render(
    <ExerciseCard
      exercise={exercise}
      weights={weights}
      date="2026-12-03"
      dayId="day-1"
    />,
  )
}

const exercise = (overrides: Partial<RoutineExercise> = {}): RoutineExercise => ({
  id: 'exercise-1',
  dayId: 'day-1',
  name: 'Press banca',
  targetSets: 3,
  sortOrder: 1,
  ...overrides,
})

describe('ExerciseCard', () => {
  it('shows the name, target sets and one row per set', () => {
    renderCard(exercise())

    expect(
      screen.getByRole('heading', { name: 'Press banca' }),
    ).toBeVisible()
    expect(screen.getByText('3 series')).toBeVisible()
    expect(screen.getByText('Fila 1')).toBeVisible()
    expect(screen.getByText('Fila 2')).toBeVisible()
    expect(screen.getByText('Fila 3')).toBeVisible()
    expect(screen.queryByText('Fila 4')).not.toBeInTheDocument()
  })

  it('uses the singular label for a single set', () => {
    renderCard(exercise({ targetSets: 1 }))

    expect(screen.getByText('1 serie')).toBeVisible()
    expect(screen.getByText('Fila 1')).toBeVisible()
  })

  it('renders no rows when the target sets are zero', () => {
    renderCard(exercise({ targetSets: 0 }))

    expect(
      screen.getByText('Este ejercicio no tiene series configuradas.'),
    ).toBeVisible()
    expect(screen.queryByText(/^Fila /)).not.toBeInTheDocument()
  })
})
