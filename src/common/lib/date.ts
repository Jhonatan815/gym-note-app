export type WeekdayNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function getTodayIsoDate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function getWeekdayNumber(date: Date = new Date()): WeekdayNumber {
  const day = date.getDay()
  return (((day + 6) % 7) + 1) as WeekdayNumber
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    return isoDate
  }

  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
  }).format(date)
}
