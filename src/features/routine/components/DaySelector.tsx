import type { WeekdayNumber } from '@/common/lib/date'
import type { RoutineDayWithExercises } from '@/features/routine/types/routine'

type DaySelectorProps = {
  selected: WeekdayNumber
  onSelect: (day: WeekdayNumber) => void
  days: RoutineDayWithExercises[]
}

const weekdays: Array<{
  day: WeekdayNumber
  short: string
  full: string
}> = [
  { day: 1, short: 'L', full: 'Lunes' },
  { day: 2, short: 'M', full: 'Martes' },
  { day: 3, short: 'X', full: 'Miércoles' },
  { day: 4, short: 'J', full: 'Jueves' },
  { day: 5, short: 'V', full: 'Viernes' },
  { day: 6, short: 'S', full: 'Sábado' },
  { day: 7, short: 'D', full: 'Domingo' },
]

export function DaySelector({ selected, onSelect, days }: DaySelectorProps) {
  const configuredDays = new Set(days.map((day) => day.dayOfWeek))

  return (
    <nav aria-label="Días de la rutina">
      <div className="grid grid-cols-7 gap-0.5">
        {weekdays.map(({ day, short, full }) => {
          const isSelected = selected === day
          const isConfigured = configuredDays.has(day)

          return (
            <button
              key={day}
              type="button"
              aria-label={full}
              aria-pressed={isSelected}
              aria-current={isSelected ? 'date' : undefined}
              data-configured={isConfigured}
              onClick={() => onSelect(day)}
              className={`flex min-h-11 min-w-0 flex-col items-center justify-center rounded-lg border px-1 py-2 text-sm font-semibold transition-colors ${
                isSelected
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-border bg-surface-muted text-content-muted hover:border-brand-500'
              }`}
            >
              <span aria-hidden="true">{short}</span>
              <span
                aria-hidden="true"
                className={`mt-1 size-1.5 rounded-full ${
                  isConfigured ? 'bg-current' : 'bg-transparent'
                }`}
              />
            </button>
          )
        })}
      </div>
    </nav>
  )
}
