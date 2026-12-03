import { describe, expect, it } from 'vitest'
import {
  formatShortDate,
  getTodayIsoDate,
  getWeekdayNumber,
} from '@/common/lib/date'

describe('date', () => {
  it('maps Monday to 1 and Sunday to 7', () => {
    expect(getWeekdayNumber(new Date(2026, 11, 7, 12))).toBe(1)
    expect(getWeekdayNumber(new Date(2026, 11, 13, 12))).toBe(7)
  })

  it('keeps the local date around midnight without converting to UTC', () => {
    expect(getTodayIsoDate(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01')
    expect(getTodayIsoDate(new Date(2026, 11, 31, 23, 45))).toBe('2026-12-31')
  })

  it('formats a short Spanish date from an ISO date', () => {
    const formatted = formatShortDate('2026-01-15')

    expect(formatted).toContain('15')
    expect(formatted.toLowerCase()).toContain('ene')
  })

  it('returns the original value when the ISO date is invalid', () => {
    expect(formatShortDate('not-a-date')).toBe('not-a-date')
  })
})
