export type WeightParseError = 'empty' | 'format' | 'negative' | 'precision'

export type WeightParseResult =
  | { ok: true; value: number }
  | { ok: false; error: WeightParseError }

export function parseWeightInput(raw: string): WeightParseResult {
  const trimmed = raw.trim()

  if (trimmed.length === 0) {
    return { ok: false, error: 'empty' }
  }

  if (trimmed.startsWith('-')) {
    return { ok: false, error: 'negative' }
  }

  if (/\s/.test(trimmed)) {
    return { ok: false, error: 'format' }
  }

  const normalized = trimmed.replace(',', '.')

  if (!/^\d+(?:\.\d+)?$/.test(normalized)) {
    return { ok: false, error: 'format' }
  }

  const [, decimals] = normalized.split('.')

  if (decimals !== undefined && decimals.length > 2) {
    return { ok: false, error: 'precision' }
  }

  const value = Number(normalized)

  if (!Number.isFinite(value) || value < 0) {
    return { ok: false, error: 'format' }
  }

  return { ok: true, value }
}

export function formatWeight(value: number): string {
  if (!Number.isFinite(value)) {
    return ''
  }

  return (Math.round((value + Number.EPSILON) * 100) / 100)
    .toFixed(2)
    .replace(/\.?0+$/, '')
    .replace('.', ',')
}
