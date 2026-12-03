import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getTodayIsoDate } from '@/common/lib/date'
import { AuthRequiredError } from '@/common/lib/errors'

const supabaseMock = vi.hoisted(() => ({
  auth: {
    getSession: vi.fn(),
  },
  from: vi.fn(),
}))

vi.mock('@/common/supabase/client', () => ({
  supabase: supabaseMock,
}))

import {
  deleteWeightLog,
  fetchDayWeights,
  fetchRoutineWeek,
  saveWeightLog,
} from '@/features/routine/api/routineApi'

type QueryResult = {
  data?: unknown
  error?: unknown
}

type QueryBuilder = {
  select: ReturnType<typeof vi.fn>
  eq: ReturnType<typeof vi.fn>
  order: ReturnType<typeof vi.fn>
  in: ReturnType<typeof vi.fn>
  lt: ReturnType<typeof vi.fn>
  upsert: ReturnType<typeof vi.fn>
  delete: ReturnType<typeof vi.fn>
  single: ReturnType<typeof vi.fn>
} & PromiseLike<QueryResult>

const chainableMethods = [
  'select',
  'eq',
  'order',
  'in',
  'lt',
  'upsert',
  'delete',
] as const

function createQueryBuilder(result: QueryResult): QueryBuilder {
  const builder = {
    select: vi.fn(),
    eq: vi.fn(),
    order: vi.fn(),
    in: vi.fn(),
    lt: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
    single: vi.fn(() => Promise.resolve(result)),
  } as unknown as QueryBuilder

  for (const method of chainableMethods) {
    builder[method].mockReturnValue(builder)
  }

  builder.then = (onfulfilled, onrejected) =>
    Promise.resolve(result).then(onfulfilled, onrejected)

  return builder
}

function queueQueries(
  first: QueryResult,
  ...rest: QueryResult[]
): [QueryBuilder, QueryBuilder, ...QueryBuilder[]] {
  const builders = [first, ...rest].map((result) =>
    createQueryBuilder(result),
  )

  for (const builder of builders) {
    supabaseMock.from.mockReturnValueOnce(builder)
  }

  return builders as [QueryBuilder, QueryBuilder, ...QueryBuilder[]]
}

const session = {
  data: { session: { user: { id: 'user-1' } } },
  error: null,
}

const dayRow = (
  overrides: Partial<{
    id: string
    day_of_week: number
    title: string
    is_rest_day: boolean
    routine_exercises: unknown[] | null
  }> = {},
) => ({
  id: 'day-1',
  user_id: 'user-1',
  day_of_week: 1,
  title: 'Pecho',
  is_rest_day: false,
  routine_exercises: [],
  ...overrides,
})

const exerciseRow = (
  overrides: Partial<{
    id: string
    day_id: string
    name: string
    target_sets: number
    sort_order: number
  }> = {},
) => ({
  id: 'exercise-1',
  day_id: 'day-1',
  user_id: 'user-1',
  name: 'Press banca',
  target_sets: 3,
  sort_order: 1,
  ...overrides,
})

const weightRow = (
  overrides: Partial<{
    id: string
    exercise_id: string
    set_number: number
    weight_kg: number | string
    logged_date: string
  }> = {},
) => ({
  id: 'log-1',
  exercise_id: 'exercise-1',
  user_id: 'user-1',
  set_number: 1,
  weight_kg: 42.5,
  logged_date: '2026-12-03',
  ...overrides,
})

beforeEach(() => {
  vi.clearAllMocks()
  supabaseMock.auth.getSession.mockResolvedValue(session)
})

describe('fetchRoutineWeek', () => {
  it('maps days and exercises sorted by weekday and sort order', async () => {
    queueQueries({
      data: [
        dayRow({
          id: 'day-3',
          day_of_week: 3,
          title: 'Pierna',
          routine_exercises: [
            exerciseRow({
              id: 'exercise-b',
              day_id: 'day-3',
              name: 'Sentadilla',
              sort_order: 2,
            }),
            exerciseRow({
              id: 'exercise-a',
              day_id: 'day-3',
              name: 'Prensa',
              sort_order: 1,
            }),
          ],
        }),
        dayRow({
          id: 'day-1',
          day_of_week: 1,
          title: 'Pecho',
        }),
      ],
      error: null,
    })

    const week = await fetchRoutineWeek()

    expect(week).toEqual([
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
        exercises: [
          {
            id: 'exercise-a',
            dayId: 'day-3',
            name: 'Prensa',
            targetSets: 3,
            sortOrder: 1,
          },
          {
            id: 'exercise-b',
            dayId: 'day-3',
            name: 'Sentadilla',
            targetSets: 3,
            sortOrder: 2,
          },
        ],
      },
    ])
    expect(supabaseMock.from).toHaveBeenCalledWith('routine_days')
  })

  it('tolerates missing exercises and out-of-range weekdays', async () => {
    queueQueries({
      data: [
        dayRow({
          id: 'day-2',
          day_of_week: 2,
          title: 'Espalda',
          routine_exercises: null,
        }),
        dayRow({ id: 'day-0', day_of_week: 0 }),
        dayRow({ id: 'day-8', day_of_week: 8 }),
      ],
      error: null,
    })

    const week = await fetchRoutineWeek()

    expect(week).toHaveLength(1)
    expect(week[0]).toMatchObject({
      id: 'day-2',
      dayOfWeek: 2,
      exercises: [],
    })
  })

  it('normalizes invalid target sets and sort order', async () => {
    queueQueries({
      data: [
        dayRow({
          routine_exercises: [
            exerciseRow({
              id: 'exercise-1',
              target_sets: 0,
              sort_order: Number.NaN,
            }),
          ],
        }),
      ],
      error: null,
    })

    const [day] = await fetchRoutineWeek()

    expect(day?.exercises[0]).toMatchObject({
      targetSets: 0,
      sortOrder: 0,
    })
  })

  it('requires a session', async () => {
    supabaseMock.auth.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    })

    await expect(fetchRoutineWeek()).rejects.toBeInstanceOf(AuthRequiredError)
    expect(supabaseMock.from).not.toHaveBeenCalled()
  })

  it('propagates query errors', async () => {
    queueQueries({ data: null, error: new Error('sin red') })

    await expect(fetchRoutineWeek()).rejects.toThrow('sin red')
  })
})

describe('fetchDayWeights', () => {
  it('returns empty maps without querying when there are no exercises', async () => {
    await expect(
      fetchDayWeights({ dayId: 'day-1', exerciseIds: [], date: '2026-12-03' }),
    ).resolves.toEqual({ today: {}, previous: {} })

    expect(supabaseMock.auth.getSession).not.toHaveBeenCalled()
    expect(supabaseMock.from).not.toHaveBeenCalled()
  })

  it('maps today logs and keeps the latest previous log per set', async () => {
    const [todayBuilder, previousBuilder] = queueQueries(
      {
        data: [
          weightRow({
            id: 'today-1',
            set_number: 1,
            weight_kg: 50,
            logged_date: '2026-12-03',
          }),
          weightRow({
            id: 'today-2',
            set_number: 2,
            weight_kg: '42.5',
            logged_date: '2026-12-03',
          }),
        ],
        error: null,
      },
      {
        data: [
          weightRow({
            id: 'previous-1',
            set_number: 1,
            weight_kg: 47,
            logged_date: '2026-11-28',
          }),
          weightRow({
            id: 'previous-2',
            set_number: 1,
            weight_kg: 45,
            logged_date: '2026-11-21',
          }),
        ],
        error: null,
      },
    )

    const weights = await fetchDayWeights({
      dayId: 'day-1',
      exerciseIds: ['exercise-1'],
      date: '2026-12-03',
    })

    expect(weights.today['exercise-1:1']).toMatchObject({
      id: 'today-1',
      weightKg: 50,
    })
    expect(weights.today['exercise-1:2']).toMatchObject({
      id: 'today-2',
      weightKg: 42.5,
    })
    expect(weights.previous['exercise-1:1']).toEqual({
      weightKg: 47,
      loggedDate: '2026-11-28',
    })
    expect(todayBuilder.in).toHaveBeenCalledWith('exercise_id', ['exercise-1'])
    expect(todayBuilder.eq).toHaveBeenCalledWith(
      'logged_date',
      '2026-12-03',
    )
    expect(previousBuilder.lt).toHaveBeenCalledWith(
      'logged_date',
      '2026-12-03',
    )
    expect(previousBuilder.order).toHaveBeenCalledWith('logged_date', {
      ascending: false,
    })
  })

  it('rejects a non numeric weight string', async () => {
    queueQueries(
      {
        data: [weightRow({ weight_kg: 'no-es-un-peso' })],
        error: null,
      },
      { data: [], error: null },
    )

    await expect(
      fetchDayWeights({
        dayId: 'day-1',
        exerciseIds: ['exercise-1'],
        date: '2026-12-03',
      }),
    ).rejects.toThrow('Los datos de peso recibidos no son válidos')
  })

  it('propagates the today query error', async () => {
    queueQueries(
      { data: null, error: new Error('hoy falló') },
      { data: [], error: null },
    )

    await expect(
      fetchDayWeights({
        dayId: 'day-1',
        exerciseIds: ['exercise-1'],
        date: '2026-12-03',
      }),
    ).rejects.toThrow('hoy falló')
  })

  it('propagates the previous query error', async () => {
    queueQueries(
      { data: [], error: null },
      { data: null, error: new Error('previos falló') },
    )

    await expect(
      fetchDayWeights({
        dayId: 'day-1',
        exerciseIds: ['exercise-1'],
        date: '2026-12-03',
      }),
    ).rejects.toThrow('previos falló')
  })
})

describe('saveWeightLog', () => {
  it('upserts today with the local date and maps the stored log', async () => {
    const [builder] = queueQueries({
      data: weightRow({ weight_kg: '43.25' }),
      error: null,
    })

    const log = await saveWeightLog({
      exerciseId: 'exercise-1',
      setNumber: 1,
      weightKg: 43.25,
    })

    expect(builder.upsert).toHaveBeenCalledWith(
      {
        exercise_id: 'exercise-1',
        user_id: 'user-1',
        set_number: 1,
        weight_kg: 43.25,
        logged_date: getTodayIsoDate(),
      },
      { onConflict: 'exercise_id,set_number,logged_date' },
    )
    expect(builder.select).toHaveBeenCalledWith('*')
    expect(builder.single).toHaveBeenCalledTimes(1)
    expect(log).toMatchObject({ weightKg: 43.25, loggedDate: '2026-12-03' })
  })

  it.each([
    ['zero set', { setNumber: 0, weightKg: 40 }],
    ['negative set', { setNumber: -1, weightKg: 40 }],
    ['negative weight', { setNumber: 1, weightKg: -1 }],
    ['infinite weight', { setNumber: 1, weightKg: Number.POSITIVE_INFINITY }],
    ['extra decimals', { setNumber: 1, weightKg: 40.555 }],
  ])('rejects an invalid payload (%s)', async (_label, payload) => {
    await expect(
      saveWeightLog({ exerciseId: 'exercise-1', ...payload }),
    ).rejects.toThrow()

    expect(supabaseMock.from).not.toHaveBeenCalled()
  })

  it('propagates upsert errors', async () => {
    queueQueries({ data: null, error: new Error('no se pudo guardar') })

    await expect(
      saveWeightLog({
        exerciseId: 'exercise-1',
        setNumber: 1,
        weightKg: 40,
      }),
    ).rejects.toThrow('no se pudo guardar')
  })
})

describe('deleteWeightLog', () => {
  it('deletes the current user log for today', async () => {
    const [builder] = queueQueries({ data: null, error: null })

    await expect(
      deleteWeightLog({ exerciseId: 'exercise-1', setNumber: 2 }),
    ).resolves.toBeUndefined()

    expect(supabaseMock.from).toHaveBeenCalledWith('weight_logs')
    expect(builder.delete).toHaveBeenCalledTimes(1)
    expect(builder.eq).toHaveBeenNthCalledWith(
      1,
      'exercise_id',
      'exercise-1',
    )
    expect(builder.eq).toHaveBeenNthCalledWith(2, 'set_number', 2)
    expect(builder.eq).toHaveBeenNthCalledWith(
      3,
      'logged_date',
      getTodayIsoDate(),
    )
    expect(builder.eq).toHaveBeenNthCalledWith(4, 'user_id', 'user-1')
  })

  it('rejects an invalid set number', async () => {
    await expect(
      deleteWeightLog({ exerciseId: 'exercise-1', setNumber: 0 }),
    ).rejects.toThrow('El número de serie no es válido')

    expect(supabaseMock.from).not.toHaveBeenCalled()
  })

  it('propagates delete errors', async () => {
    queueQueries({ data: null, error: new Error('no se pudo borrar') })

    await expect(
      deleteWeightLog({ exerciseId: 'exercise-1', setNumber: 1 }),
    ).rejects.toThrow('no se pudo borrar')
  })
})
