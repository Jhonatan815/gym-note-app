import { afterEach, describe, expect, it } from 'vitest'
import {
  clearDirty,
  dirtyKey,
  hasDirty,
  markDirty,
  resetDirty,
} from '@/common/lib/dirty-state'

afterEach(() => {
  resetDirty()
})

describe('dirty-state', () => {
  it('tracks dirty keys globally', () => {
    expect(hasDirty()).toBe(false)

    markDirty(dirtyKey('exercise-1', 1))
    markDirty(dirtyKey('exercise-1', 2))

    expect(hasDirty()).toBe(true)
  })

  it('clears only the requested key', () => {
    const first = dirtyKey('exercise-1', 1)
    const second = dirtyKey('exercise-1', 2)
    markDirty(first)
    markDirty(second)

    clearDirty(first)

    expect(hasDirty()).toBe(true)
    clearDirty(second)
    expect(hasDirty()).toBe(false)
  })

  it('resets every key', () => {
    markDirty(dirtyKey('exercise-1', 1))
    resetDirty()

    expect(hasDirty()).toBe(false)
  })
})
