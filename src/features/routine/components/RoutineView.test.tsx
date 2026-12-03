import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import {
  getTodayIsoDate,
  getWeekdayNumber,
} from '@/common/lib/date'
import type { WeekdayNumber } from '@/common/lib/date'
import { AuthRequiredError } from '@/common/lib/errors'
import { RoutineView } from '@/features/routine/components/RoutineView'
import { useDayWeights } from '@/features/routine/hooks/useDayWeights'
import { useRoutineWeek } from '@/features/routine/hooks/useRoutineWeek'
import type {
  DayWeights,
  RoutineDayWithExercises,
} from '@/features/routine/types/routine'

const hooks = vi.hoisted(() => ({
  useRoutineWeek: vi.fn(),
  useDayWeights: vi.fn(),
}))

vi.mock('@/features/routine/hooks/useRoutineWeek', () => ({
  useRoutineWeek: hooks.useRoutineWeek,
}))

vi.mock('@/features/routine/hooks/useDayWeights', () => ({
  useDayWeights: hooks.useDayWeights,
}))

vi.mock('@/features/routine/components/WeightRow', () => ({
  WeightRow: ({ setNumber }: { setNumber: number }) => (
    <p>Fila {setNumber}</p>
  ),
}))

const titles: Record<WeekdayNumber, string> = {
  1: 'Pecho',
  2: 'Espalda',
  3: 'Pierna',
  4: 'Hombro',
  5: 'Bíceps',
  6: 'Tríceps',
  7: 'Domingo libre',
}

const labels: Record<WeekdayNumber, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
}

const emptyWeights: DayWeights = { today: {}, previous: {} }

function buildWeek(
  overrides: Partial<Record<WeekdayNumber, Partial<RoutineDayWithExercises>>> = {},
): RoutineDayWithExercises[] {
  return ([1, 2, 3, 4, 5, 6, 7] as WeekdayNumber[]).map((dayOfWeek) => ({
    id: `day-${dayOfWeek}`,
    dayOfWeek,
    title: titles[dayOfWeek],
    isRestDay: false,
    exercises: [
      {
        id: `exercise-${dayOfWeek}`,
        dayId: `day-${dayOfWeek}`,
        name: `Ejercicio ${dayOfWeek}`,
        targetSets: 2,
        sortOrder: 1,
      },
    ],
    ...overrides[dayOfWeek],
  }))
}

type WeekState = {
  isPending?: boolean
  isError?: boolean
  error?: Error | null
  data?: RoutineDayWithExercises[]
  refetch?: () => void
}

function mockWeek(state: WeekState) {
  hooks.useRoutineWeek.mockReturnValue({
    isPending: state.isPending ?? false,
    isError: state.isError ?? false,
    error: state.error ?? null,
    data: state.data,
    refetch: state.refetch ?? vi.fn(),
  } as unknown as ReturnType<typeof useRoutineWeek>)
}

type WeightsState = {
  isPending?: boolean
  isError?: boolean
  error?: Error | null
  data?: DayWeights
  refetch?: () => void
}

function mockWeights(state: WeightsState = {}) {
  hooks.useDayWeights.mockReturnValue({
    isPending: state.isPending ?? false,
    isError: state.isError ?? false,
    error: state.error ?? null,
    data: state.data ?? emptyWeights,
    refetch: state.refetch ?? vi.fn(),
  } as unknown as ReturnType<typeof useDayWeights>)
}

function renderView() {
  return render(
    <MemoryRouter initialEntries={['/routine']}>
      <Routes>
        <Route path="/routine" element={<RoutineView />} />
        <Route path="/login" element={<p>Pantalla de acceso</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  mockWeights()
})

describe('RoutineView', () => {
  it('selects the current weekday by default', () => {
    const today = getWeekdayNumber()
    mockWeek({ data: buildWeek() })

    renderView()

    expect(screen.getByRole('button', { name: labels[today] })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      screen.getByRole('heading', { name: titles[today] }),
    ).toBeVisible()
  })

  it('merges the seven canonical days and changes day on selection', async () => {
    const user = userEvent.setup()
    const today = getWeekdayNumber()
    const other: WeekdayNumber = today === 1 ? 2 : 1
    mockWeek({ data: buildWeek() })

    renderView()

    expect(screen.getByRole('button', { name: 'Lunes' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Domingo' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: labels[other] }))

    expect(
      screen.getByRole('heading', { name: titles[other] }),
    ).toBeVisible()
    expect(hooks.useDayWeights).toHaveBeenLastCalledWith(
      expect.objectContaining({
        dayId: `day-${other}`,
        exerciseIds: [`exercise-${other}`],
        date: getTodayIsoDate(),
        enabled: true,
      }),
    )
  })

  it('shows the rest day without weight controls', async () => {
    const user = userEvent.setup()
    mockWeek({
      data: buildWeek({
        7: { isRestDay: true, exercises: [] },
      }),
    })

    renderView()
    await user.click(screen.getByRole('button', { name: 'Domingo' }))

    expect(screen.getByText('Descanso')).toBeVisible()
    expect(
      screen.getByText(
        'Hoy toca descansar. No hay ejercicios ni pesos que registrar.',
      ),
    ).toBeVisible()
    expect(hooks.useDayWeights).toHaveBeenLastCalledWith(
      expect.objectContaining({ dayId: 'day-7', enabled: false }),
    )
  })

  it('distinguishes a missing routine day from an empty day', async () => {
    const user = userEvent.setup()
    const today = getWeekdayNumber()
    const missing: WeekdayNumber = today === 2 ? 3 : 2
    const empty: WeekdayNumber = today === 3 ? 4 : 3
    const week = buildWeek().filter((day) => day.dayOfWeek !== missing)

    mockWeek({
      data: week.map((day) =>
        day.dayOfWeek === empty ? { ...day, exercises: [] } : day,
      ),
    })

    renderView()

    await user.click(screen.getByRole('button', { name: labels[missing] }))
    expect(
      screen.getByText('Sin rutina configurada para este día.'),
    ).toBeVisible()

    await user.click(screen.getByRole('button', { name: labels[empty] }))
    expect(
      screen.getByText('Este día no tiene ejercicios configurados.'),
    ).toBeVisible()
  })

  it('shows a loading state while the week is pending', () => {
    mockWeek({ isPending: true })

    renderView()

    expect(screen.getByRole('status', { name: 'Cargando rutina…' })).toBeVisible()
  })

  it('shows an error with retry when the week fails', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockWeek({
      isError: true,
      error: new Error('boom'),
      refetch,
    })

    renderView()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudo cargar la rutina. Revisa la conexión e inténtalo de nuevo.',
    )
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('shows an error with retry when the weights fail', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockWeek({ data: buildWeek() })
    mockWeights({ isError: true, error: new Error('pesos'), refetch })

    renderView()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudieron cargar los pesos del día.',
    )
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('redirects to /login when the week requires auth', async () => {
    mockWeek({ isError: true, error: new AuthRequiredError() })

    renderView()

    await waitFor(() =>
      expect(screen.getByText('Pantalla de acceso')).toBeVisible(),
    )
  })

  it('redirects to /login when the weights require auth', async () => {
    mockWeek({ data: buildWeek() })
    mockWeights({ isError: true, error: new AuthRequiredError() })

    renderView()

    await waitFor(() =>
      expect(screen.getByText('Pantalla de acceso')).toBeVisible(),
    )
  })
})
