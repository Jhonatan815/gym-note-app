import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getTodayIsoDate,
  getWeekdayNumber,
} from '@/common/lib/date'
import type { WeekdayNumber } from '@/common/lib/date'
import { resetDirty } from '@/common/lib/dirty-state'
import { createTestQueryClient } from '@/common/test/render'
import { RoutinePage } from '@/app/pages/RoutinePage'
import { routineKeys } from '@/features/routine/hooks/routineKeys'
import type {
  DayWeights,
  RoutineDayWithExercises,
  WeightLog,
} from '@/features/routine/types/routine'

const api = vi.hoisted(() => ({
  fetchRoutineWeek: vi.fn(),
  fetchDayWeights: vi.fn(),
  saveWeightLog: vi.fn(),
  deleteWeightLog: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('@/features/routine/api/routineApi', () => ({
  fetchRoutineWeek: api.fetchRoutineWeek,
  fetchDayWeights: api.fetchDayWeights,
  saveWeightLog: api.saveWeightLog,
  deleteWeightLog: api.deleteWeightLog,
}))

vi.mock('@/features/auth/api/authApi', () => ({
  signOut: api.signOut,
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

const week: RoutineDayWithExercises[] = (
  [1, 2, 3, 4, 5, 6, 7] as WeekdayNumber[]
).map((dayOfWeek) => ({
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
}))

const today = getWeekdayNumber()
const todayDay = week.find((day) => day.dayOfWeek === today)
const todayExercise = todayDay?.exercises[0]

let logs: Map<string, WeightLog>
let logCounter: number

function keyOf(exerciseId: string, setNumber: number): string {
  return `${exerciseId}:${setNumber}`
}

function fetchDayWeightsImpl(input: {
  exerciseIds: string[]
}): Promise<DayWeights> {
  const todayLogs: Record<string, WeightLog> = {}

  for (const exerciseId of input.exerciseIds) {
    for (const log of logs.values()) {
      if (log.exerciseId === exerciseId) {
        todayLogs[keyOf(log.exerciseId, log.setNumber)] = log
      }
    }
  }

  return Promise.resolve({ today: todayLogs, previous: {} })
}

function renderPage() {
  const queryClient = createTestQueryClient()

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/routine']}>
          <Routes>
            <Route path="/routine" element={children} />
            <Route path="/login" element={<p>Pantalla de acceso</p>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    )
  }

  return {
    queryClient,
    ...render(<RoutinePage />, { wrapper: Wrapper }),
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  resetDirty()
  logs = new Map()
  logCounter = 0

  api.fetchRoutineWeek.mockResolvedValue(week)
  api.fetchDayWeights.mockImplementation(fetchDayWeightsImpl)
  api.saveWeightLog.mockImplementation(
    (input: {
      exerciseId: string
      setNumber: number
      weightKg: number
    }): Promise<WeightLog> => {
      logCounter += 1
      const log: WeightLog = {
        id: `log-${logCounter}`,
        exerciseId: input.exerciseId,
        setNumber: input.setNumber,
        weightKg: input.weightKg,
        loggedDate: getTodayIsoDate(),
      }
      logs.set(keyOf(input.exerciseId, input.setNumber), log)
      return Promise.resolve(log)
    },
  )
  api.deleteWeightLog.mockImplementation(
    (input: { exerciseId: string; setNumber: number }): Promise<void> => {
      logs.delete(keyOf(input.exerciseId, input.setNumber))
      return Promise.resolve()
    },
  )
  api.signOut.mockResolvedValue(undefined)
})

describe('RoutinePage integration', () => {
  it('loads the seven days with the current day selected', async () => {
    renderPage()

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: titles[today] }),
      ).toBeVisible(),
    )

    expect(screen.getByRole('button', { name: 'Lunes' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Domingo' })).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Domingo' }),
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('registers, edits and deletes a weight for the current day', async () => {
    const user = userEvent.setup()

    renderPage()

    const input = await screen.findByLabelText('Peso serie 1')
    await user.type(input, '42,5')
    await user.click(screen.getAllByRole('button', { name: 'Guardar' })[0]!)

    expect(api.saveWeightLog).toHaveBeenLastCalledWith(
      {
        exerciseId: todayExercise?.id,
        setNumber: 1,
        weightKg: 42.5,
      },
      expect.anything(),
    )
    await waitFor(() => expect(input).toHaveValue('42,5'))
    expect(screen.getAllByText('Guardado')[0]).toBeVisible()

    await user.clear(input)
    await user.type(input, '45')
    await user.click(screen.getAllByRole('button', { name: 'Guardar' })[0]!)

    expect(api.saveWeightLog).toHaveBeenLastCalledWith(
      {
        exerciseId: todayExercise?.id,
        setNumber: 1,
        weightKg: 45,
      },
      expect.anything(),
    )
    await waitFor(() => expect(input).toHaveValue('45'))
    expect(screen.getAllByLabelText('Peso serie 1')).toHaveLength(1)

    await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]!)

    expect(api.deleteWeightLog).toHaveBeenCalledWith(
      {
        exerciseId: todayExercise?.id,
        setNumber: 1,
      },
      expect.anything(),
    )
    await waitFor(() => expect(input).toHaveValue(''))
  })

  it('allows logging on another weekday using the current date', async () => {
    const user = userEvent.setup()
    const other: WeekdayNumber = today === 1 ? 2 : 1
    const otherDay = week.find((day) => day.dayOfWeek === other)

    renderPage()

    await screen.findByLabelText('Peso serie 1')
    await user.click(screen.getByRole('button', { name: labels[other] }))

    const input = await screen.findByLabelText('Peso serie 1')
    await user.type(input, '30')
    await user.click(screen.getAllByRole('button', { name: 'Guardar' })[0]!)

    expect(api.fetchDayWeights).toHaveBeenLastCalledWith(
      expect.objectContaining({
        dayId: `day-${other}`,
        exerciseIds: [otherDay?.exercises[0]?.id],
        date: getTodayIsoDate(),
      }),
    )
    expect(api.saveWeightLog).toHaveBeenLastCalledWith(
      {
        exerciseId: otherDay?.exercises[0]?.id,
        setNumber: 1,
        weightKg: 30,
      },
      expect.anything(),
    )
  })

  it('keeps the draft when the sign out confirmation is cancelled', async () => {
    const user = userEvent.setup()

    renderPage()

    const input = await screen.findByLabelText('Peso serie 1')
    await user.type(input, '43')

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(screen.getByRole('alertdialog')).toBeVisible()
    expect(api.signOut).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(api.signOut).not.toHaveBeenCalled()
    expect(input).toHaveValue('43')
  })

  it('discards the draft, clears the cache and redirects on sign out', async () => {
    const user = userEvent.setup()
    const { queryClient } = renderPage()

    const input = await screen.findByLabelText('Peso serie 1')
    await user.type(input, '43')

    await waitFor(() =>
      expect(queryClient.getQueryData(routineKeys.week())).toBeDefined(),
    )

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    await user.click(
      screen.getByRole('button', { name: 'Descartar y salir' }),
    )

    await waitFor(() =>
      expect(screen.getByText('Pantalla de acceso')).toBeVisible(),
    )

    expect(api.signOut).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData(routineKeys.week())).toBeUndefined()
  })
})
