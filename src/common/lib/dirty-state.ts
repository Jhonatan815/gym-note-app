const dirtyKeys = new Set<string>()

export function dirtyKey(exerciseId: string, setNumber: number): string {
  return `${exerciseId}:${setNumber}`
}

export function markDirty(key: string): void {
  dirtyKeys.add(key)
}

export function clearDirty(key: string): void {
  dirtyKeys.delete(key)
}

export function hasDirty(): boolean {
  return dirtyKeys.size > 0
}

export function resetDirty(): void {
  dirtyKeys.clear()
}
