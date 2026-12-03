import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { resetDirty } from '@/common/lib/dirty-state'
import { AuthRequiredError } from '@/common/lib/errors'
import { WeightRow } from '@/features/routine/components/WeightRow'
import { useDeleteWeight } from '@/features/routine/hooks/useDeleteWeight'
import { useSaveWeight } from '@/features/routine/hooks/useSaveWeight'
import type { DeleteWeightVariables } from '@/features/routine/hooks/useDeleteWeight'
import type { SaveWeightVariables } from '@/features/routine/hooks/useSaveWeight'
import type { WeightLog } from '@/features/routine/types/routine'

vi.mock('@/features/routine/hooks/useSaveWeight', () => ({
  useSaveWeight: vi.fn(),
}))

vi.mock('@/features/routine/hooks/useDeleteWeight', () => ({
  useDeleteWeight: vi.fn(),
}))

const useSaveWeightMock = vi.mocked(useSaveWeight)
const useDeleteWeightMock = vi.mocked(useDeleteWeight)
const saveMutate = vi.fn()
const deleteMutate = vi.fn()

type MutationState = {
  isPending?: boolean
  isSuccess?: boolean
  error?: Error | null
}

function mockSave(state: MutationState = {}) {
  useSaveWeightMock.mockReturnValue({
    mutate: saveMutate,
    isPending: state.isPending ?? false,
    isSuccess: state.isSuccess ?? false,
    error: state.error ?? null,
  } as unknown as ReturnType<typeof useSaveWeight>)
}

function mockDelete(state: MutationState = {}) {
  useDeleteWeightMock.mockReturnValue({
    mutate: deleteMutate,
    isPending: state.isPending ?? false,
    isSuccess: state.isSuccess ?? false,
    error: state.error ?? null,
  } as unknown as ReturnType<typeof useDeleteWeight>)
}

function storedLog(weightKg: number): WeightLog {
  return {
    id: 'log-1',
    exerciseId: 'exercise-1',
    setNumber: 1,
    weightKg,
    loggedDate: '2026-12-03',
  }
}

function renderRow(
  props: Partial<{
    todayLog: WeightLog
    previous: { weightKg: number; loggedDate: string }
  }> = {},
) {
  return render(
    <MemoryRouter initialEntries={['/routine']}>
      <Routes>
        <Route
          path="/routine"
          element={
            <WeightRow
              exerciseId="exercise-1"
              setNumber={1}
              targetSets={3}
              todayLog={props.todayLog}
              previous={props.previous}
              dayId="day-1"
              date="2026-12-03"
            />
          }
        />
        <Route path="/login" element={<p>Pantalla de acceso</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  saveMutate.mockReset()
  deleteMutate.mockReset()
  resetDirty()
  mockSave()
  mockDelete()
})

describe('WeightRow', () => {
  it('uses a decimal input and saves a comma separated weight', async () => {
    const user = userEvent.setup()
    mockSave({ isSuccess: true })
    saveMutate.mockImplementation(
      (
        variables: SaveWeightVariables,
        options?: { onSuccess?: (log: WeightLog) => void },
      ) => {
        options?.onSuccess?.(storedLog(variables.weightKg))
      },
    )

    renderRow()

    const input = screen.getByLabelText('Peso serie 1')
    expect(input).toHaveAttribute('inputmode', 'decimal')

    await user.type(input, '42,5')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(saveMutate).toHaveBeenCalledWith(
      { exerciseId: 'exercise-1', setNumber: 1, weightKg: 42.5 },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    expect(screen.getByRole('status')).toHaveTextContent('Guardado')
    expect(input).toHaveValue('42,5')
  })

  it('shows the most recent previous weight with its date', () => {
    renderRow({
      previous: { weightKg: 40.5, loggedDate: '2026-11-28' },
    })

    expect(screen.getByText(/Último: 40,5 kg/)).toBeVisible()
    expect(screen.getByText(/28/)).toBeVisible()
  })

  it('shows a message when there is no previous record', () => {
    renderRow()

    expect(screen.getByText('Sin registro previo')).toBeVisible()
  })

  it('rejects an empty field without calling the API', async () => {
    const user = userEvent.setup()

    renderRow({ todayLog: storedLog(40) })

    const input = screen.getByLabelText('Peso serie 1')
    expect(input).toHaveValue('40')

    await user.clear(input)
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(
      screen.getByText('Introduce un peso antes de guardar.'),
    ).toBeVisible()
    expect(saveMutate).not.toHaveBeenCalled()
  })

  it('rejects values with more than two decimals', async () => {
    const user = userEvent.setup()

    renderRow()

    await user.type(screen.getByLabelText('Peso serie 1'), '42,555')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(
      screen.getByText('Usa como máximo dos decimales.'),
    ).toBeVisible()
    expect(saveMutate).not.toHaveBeenCalled()
  })

  it('keeps the draft and shows an error when saving fails', async () => {
    const user = userEvent.setup()
    mockSave({ error: new Error('sin red') })

    renderRow()

    const input = screen.getByLabelText('Peso serie 1')
    await user.type(input, '42')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(
      screen.getByText(
        'No se pudo guardar. Revisa la conexión y reintenta.',
      ),
    ).toBeVisible()
    expect(input).toHaveValue('42')
    expect(saveMutate).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(saveMutate).toHaveBeenCalledTimes(2)
  })

  it('edits an existing weight without duplicating the row', async () => {
    const user = userEvent.setup()
    mockSave({ isSuccess: true })
    saveMutate.mockImplementation(
      (
        variables: SaveWeightVariables,
        options?: { onSuccess?: (log: WeightLog) => void },
      ) => {
        options?.onSuccess?.(storedLog(variables.weightKg))
      },
    )

    renderRow({ todayLog: storedLog(40) })

    const input = screen.getByLabelText('Peso serie 1')
    expect(input).toHaveValue('40')

    await user.clear(input)
    await user.type(input, '45,5')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(saveMutate).toHaveBeenCalledWith(
      { exerciseId: 'exercise-1', setNumber: 1, weightKg: 45.5 },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    expect(input).toHaveValue('45,5')
  })

  it('deletes an existing record and clears the row', async () => {
    const user = userEvent.setup()
    mockDelete({ isSuccess: true })
    deleteMutate.mockImplementation(
      (
        _variables: DeleteWeightVariables,
        options?: { onSuccess?: () => void },
      ) => {
        options?.onSuccess?.()
      },
    )

    renderRow({ todayLog: storedLog(40) })

    await user.click(screen.getByRole('button', { name: 'Eliminar' }))

    expect(deleteMutate).toHaveBeenCalledWith(
      { exerciseId: 'exercise-1', setNumber: 1 },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    expect(screen.getByRole('status')).toHaveTextContent('Eliminado')
    expect(screen.getByLabelText('Peso serie 1')).toHaveValue('')
  })

  it('only offers delete when there is a record for today', () => {
    renderRow()

    expect(
      screen.queryByRole('button', { name: 'Eliminar' }),
    ).not.toBeInTheDocument()
  })

  it('redirects to /login when saving requires auth', async () => {
    mockSave({ error: new AuthRequiredError() })

    renderRow()

    await waitFor(() =>
      expect(screen.getByText('Pantalla de acceso')).toBeVisible(),
    )
    expect(
      screen.queryByText(
        'No se pudo guardar. Revisa la conexión y reintenta.',
      ),
    ).not.toBeInTheDocument()
  })

  it('redirects to /login when deleting requires auth', async () => {
    mockDelete({ error: new AuthRequiredError() })

    renderRow({ todayLog: storedLog(40) })

    await waitFor(() =>
      expect(screen.getByText('Pantalla de acceso')).toBeVisible(),
    )
  })

  it('syncs external changes while the draft is clean', () => {
    const { rerender } = renderRow()

    rerender(
      <MemoryRouter initialEntries={['/routine']}>
        <Routes>
          <Route
            path="/routine"
            element={
              <WeightRow
                exerciseId="exercise-1"
                setNumber={1}
                targetSets={3}
                todayLog={storedLog(50)}
                dayId="day-1"
                date="2026-12-03"
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByLabelText('Peso serie 1')).toHaveValue('50')
  })

  it('does not overwrite an unsaved draft when the props change', async () => {
    const user = userEvent.setup()
    const { rerender } = renderRow({ todayLog: storedLog(40) })

    const input = screen.getByLabelText('Peso serie 1')
    await user.clear(input)
    await user.type(input, '43')

    rerender(
      <MemoryRouter initialEntries={['/routine']}>
        <Routes>
          <Route
            path="/routine"
            element={
              <WeightRow
                exerciseId="exercise-1"
                setNumber={1}
                targetSets={3}
                todayLog={storedLog(50)}
                dayId="day-1"
                date="2026-12-03"
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByLabelText('Peso serie 1')).toHaveValue('43')
  })
})
