import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { DaySelector } from '@/features/routine/components/DaySelector'
import type { RoutineDayWithExercises } from '@/features/routine/types/routine'

const days: RoutineDayWithExercises[] = [
  {
    id: 'day-1',
    dayOfWeek: 1,
    title: 'Pecho',
    isRestDay: false,
    exercises: [],
  },
  {
    id: 'day-3',
    dayOfWeek: 3,
    title: 'Pierna',
    isRestDay: false,
    exercises: [],
  },
]

const weekdayLabels = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
]

describe('DaySelector', () => {
  it('renders the seven weekdays with accessible labels', () => {
    render(<DaySelector selected={1} onSelect={vi.fn()} days={days} />)

    for (const label of weekdayLabels) {
      expect(screen.getByRole('button', { name: label })).toBeVisible()
    }
  })

  it('marks the selected day as pressed and current', () => {
    render(<DaySelector selected={3} onSelect={vi.fn()} days={days} />)

    const selected = screen.getByRole('button', { name: 'Miércoles' })
    expect(selected).toHaveAttribute('aria-pressed', 'true')
    expect(selected).toHaveAttribute('aria-current', 'date')

    const other = screen.getByRole('button', { name: 'Lunes' })
    expect(other).toHaveAttribute('aria-pressed', 'false')
  })

  it('marks which days have a configured routine', () => {
    render(<DaySelector selected={1} onSelect={vi.fn()} days={days} />)

    expect(screen.getByRole('button', { name: 'Lunes' })).toHaveAttribute(
      'data-configured',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Martes' })).toHaveAttribute(
      'data-configured',
      'false',
    )
  })

  it('calls onSelect with the weekday number', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<DaySelector selected={1} onSelect={onSelect} days={days} />)

    await user.click(screen.getByRole('button', { name: 'Domingo' }))

    expect(onSelect).toHaveBeenCalledWith(7)
  })
})
