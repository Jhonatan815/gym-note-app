import { describe, expect, it } from 'vitest'
import { formatWeight, parseWeightInput } from '@/common/lib/weight'

describe('parseWeightInput', () => {
  it.each(['42.5', '42,5', ' 42,5 '])(
    'accepts the valid value %s',
    (raw) => {
      expect(parseWeightInput(raw)).toEqual({ ok: true, value: 42.5 })
    },
  )

  it('accepts zero', () => {
    expect(parseWeightInput('0')).toEqual({ ok: true, value: 0 })
  })

  it('rejects an empty value', () => {
    expect(parseWeightInput('   ')).toEqual({ ok: false, error: 'empty' })
  })

  it('rejects internal spaces', () => {
    expect(parseWeightInput('4 2,5')).toEqual({ ok: false, error: 'format' })
  })

  it('rejects negative values', () => {
    expect(parseWeightInput('-1')).toEqual({ ok: false, error: 'negative' })
  })

  it('rejects text', () => {
    expect(parseWeightInput('abc')).toEqual({ ok: false, error: 'format' })
  })

  it('rejects more than two decimals', () => {
    expect(parseWeightInput('42,555')).toEqual({
      ok: false,
      error: 'precision',
    })
  })
})

describe('formatWeight', () => {
  it('formats with a comma and trims trailing zeros', () => {
    expect(formatWeight(42.5)).toBe('42,5')
    expect(formatWeight(42)).toBe('42')
    expect(formatWeight(0)).toBe('0')
    expect(formatWeight(42.555)).toBe('42,56')
  })

  it('returns an empty string for non-finite values', () => {
    expect(formatWeight(Number.NaN)).toBe('')
  })
})
