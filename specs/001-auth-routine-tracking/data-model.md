# Data Model — Gymnote v1

**Feature**: `001-auth-routine-tracking` | **Date**: 2026-12-03

El esquema PostgreSQL ya existe en Supabase y **no se modifica** en esta entrega. Este documento fija el contrato que consumen las features y las validaciones que la aplicación debe aplicar antes y después de cada operación.

## Tablas existentes

### `routine_days`

Día de la plantilla semanal de una cuenta.

| Columna | Tipo asumido | Nulable | Reglas |
|---------|--------------|---------|--------|
| `id` | `uuid` (PK, default) | No | Identificador del día |
| `user_id` | `uuid` | No | Dueño del registro; RLS `auth.uid() = user_id` |
| `day_of_week` | `smallint` | No | 1 = lunes … 7 = domingo |
| `title` | `text` | No | Título visible; no vacío |
| `is_rest_day` | `boolean` | No | `true` oculta ejercicios y controles de peso |

**Unicidad esperada**: `(user_id, day_of_week)`. Debe verificarse en el proyecto Supabase; si no existe, la UI tolera duplicados mostrando el primero por `day_of_week` y evitando escrituras sobre días duplicados.

**Relación**: 1 día → N ejercicios (`routine_exercises.day_id`).

### `routine_exercises`

Ejercicio asignado a un día de rutina.

| Columna | Tipo asumido | Nulable | Reglas |
|---------|--------------|---------|--------|
| `id` | `uuid` (PK, default) | No | Identificador del ejercicio |
| `day_id` | `uuid` (FK → `routine_days.id`) | No | Día al que pertenece |
| `user_id` | `uuid` | No | RLS `auth.uid() = user_id` |
| `name` | `text` | No | Nombre visible; no vacío |
| `target_sets` | `integer` | No | Series objetivo; `>= 0`; 0 ⇒ sin filas de peso |
| `sort_order` | `integer` | No | Orden dentro del día; ascendente |

**Relación**: N ejercicios → 1 día; 1 ejercicio → N registros de peso.

### `weight_logs`

Peso registrado para una serie de un ejercicio en una fecha.

| Columna | Tipo asumido | Nulable | Reglas |
|---------|--------------|---------|--------|
| `id` | `uuid` (PK, default) | No | Identificador del registro |
| `exercise_id` | `uuid` (FK → `routine_exercises.id`) | No | Ejercicio registrado |
| `user_id` | `uuid` | No | RLS `auth.uid() = user_id` |
| `set_number` | `integer` | No | Serie; `>= 1` y `<= target_sets` en la UI |
| `weight_kg` | `numeric` | No | `>= 0`, máximo 2 decimales en la UI |
| `logged_date` | `date` | No | Fecha local del guardado (no UTC) |

**Restricción única**: `(exercise_id, set_number, logged_date)`. Es la clave de negocio del upsert; un nuevo guardado para la misma combinación reemplaza el valor existente.

**Índices recomendados a verificar** (no se crean en esta entrega): `(user_id, logged_date)` para los registros del día y `(exercise_id, logged_date DESC)` para el último peso previo. RLS filtra por `user_id` en toda consulta.

## Tipos TypeScript (`src/common/supabase/database.types.ts`)

El cliente se instancia con `createClient<Database>`; estos tipos son la fuente de verdad de compilación hasta poder regenerarlos con el CLI.

```ts
type WeekdayNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 // se define en src/common/lib/date.ts

type RoutineDayRow = {
  id: string
  user_id: string
  day_of_week: WeekdayNumber
  title: string
  is_rest_day: boolean
}

type RoutineExerciseRow = {
  id: string
  day_id: string
  user_id: string
  name: string
  target_sets: number
  sort_order: number
}

type WeightLogRow = {
  id: string
  exercise_id: string
  user_id: string
  set_number: number
  weight_kg: number
  logged_date: string // YYYY-MM-DD
}

type WeightLogInsert = Omit<WeightLogRow, 'id'> & { id?: string }
```

`Database.public.Tables` declara `Row`, `Insert`, `Update` y `Relationships` para las tres tablas. `Relationships` debe reflejar:
- `routine_exercises.day_id → routine_days.id`
- `weight_logs.exercise_id → routine_exercises.id`

## Modelos de dominio

Definidos en `src/features/routine/types/routine.ts` y `src/features/auth/types/auth.ts`; no exponen tipos de Supabase a los componentes.

```ts
type AuthUser = { id: string; email: string }
type AuthSession = { user: AuthUser }
type AuthCredentials = { email: string; password: string }

type RoutineDay = {
  id: string
  dayOfWeek: WeekdayNumber
  title: string
  isRestDay: boolean
}

type RoutineExercise = {
  id: string
  dayId: string
  name: string
  targetSets: number
  sortOrder: number
}

type RoutineDayWithExercises = RoutineDay & {
  exercises: RoutineExercise[]
}

type WeightLog = {
  id: string
  exerciseId: string
  setNumber: number
  weightKg: number
  loggedDate: string
}

type WeightKey = `${string}:${number}` // `${exerciseId}:${setNumber}`

type PreviousWeight = {
  weightKg: number
  loggedDate: string
}

type DayWeights = {
  today: Record<WeightKey, WeightLog>
  previous: Record<WeightKey, PreviousWeight>
}
```

La fecha de referencia (`loggedDate`) se muestra con `Intl.DateTimeFormat('es-ES')`; el peso se muestra con hasta dos decimales y separador local.

**Normalización de respuestas**: `weight_kg` puede llegar como `number` o como `string` según la serialización de PostgREST; el mapeo de API lo convierte con `Number(...)` y verifica `Number.isFinite` antes de entregarlo al dominio. No se usa coerción implícita ni `any`.

## Reglas de validación

| Regla | Dónde se aplica | Comportamiento |
|-------|-----------------|----------------|
| Email con formato y contraseña no vacía | `LoginForm` + `authApi` | Bloquea el envío y muestra validación |
| Credenciales inválidas o sin conexión | `authApi` → `useSignIn` | Mensaje genérico; no revela si el email existe |
| `day_of_week` 1–7 | Mapeo de API | Días fuera de rango se descartan y se registra un error de datos |
| Título no vacío | Render de rutina | Fallback "Día sin título" |
| `target_sets` entero ≥ 0 | Mapeo de API | Se normaliza a 0; no genera filas |
| `sort_order` | Orden de ejercicios | Se ordena ascendente; empates por nombre |
| Peso vacío | `WeightRow` + `weight.ts` | Rechazo con mensaje; conserva el registro previo |
| Peso con coma o punto, ≤ 2 decimales, ≥ 0 | `weight.ts` + `routineApi` | Recorta espacios exteriores y normaliza a número; rechaza negativo, texto, espacios internos y más de 2 decimales |
| `set_number` entero ≥ 1 y ≤ `target_sets` | Render + API | No se generan filas fuera de rango |
| Fecha `YYYY-MM-DD` local | `date.ts` + API | Se calcula al guardar; nunca UTC |
| Un registro por ejercicio/serie/fecha | `upsert` con `onConflict` | Reemplaza el existente, sin duplicar |
| Eliminación solo del registro de hoy | `useDeleteWeight` + API | Filtra por ejercicio, serie, fecha actual y usuario |

## Transiciones de estado

### Sesión

```text
unknown ──getSession()──> authenticated | anonymous
authenticated ──SIGNED_OUT / signOut──> anonymous  (queryClient.clear())
anonymous ──signIn exitoso──> authenticated       (caché limpia + sesión fijada)
authenticated ──cambio de user.id──> authenticated (caché limpiada)
```

### Día seleccionado

```text
inicial = weekday(today)
seleccionado ──click en otro día──> seleccionado
descanso ⇒ panel de descanso, sin filas
sin registro de rutina ⇒ estado "sin rutina configurada"
sin ejercicios (no descanso) ⇒ estado "sin ejercicios"
```

### Fila de peso

```text
pristine ──edición──> dirty ──guardar válido──> saving ──éxito──> saved
saving ──error──> error (conserva draft; permite reintentar)
saved ──edición──> dirty
saved ⇒ la referencia histórica no cambia: sigue siendo el registro más reciente anterior a hoy
saved ──eliminar explícito──> saving-delete ──éxito──> pristine (campo vacío, referencia previa recalculada)
```

## Patrones de acceso

| Operación | Filtros | Orden | Resultado |
|-----------|---------|-------|-----------|
| Rutina semanal | RLS por usuario | `day_of_week ASC`, `sort_order ASC` | 7 días canónicos con ejercicios |
| Pesos de hoy | `logged_date = hoy`, `exercise_id IN (ids del día)` | — | `WeightLog[]` |
| Pesos previos | `logged_date < hoy`, `exercise_id IN (ids del día)` | `logged_date DESC` | Primer registro por serie (reducción en cliente) |
| Guardar peso | upsert con `user_id`, `exercise_id`, `set_number`, `logged_date` calculada al ejecutar | — | Registro creado/actualizado |
| Eliminar peso | `exercise_id`, `set_number`, `logged_date` calculada al ejecutar, `user_id` | — | Registro eliminado |

## Volumen y retención

- Una cuenta: 7 días, ~4–10 ejercicios por día, ~3–5 series por ejercicio.
- Hasta ~350 registros nuevos por cuenta y año (una sesión diaria).
- Los registros históricos se conservan indefinidamente; la v1 solo consulta el día actual y el último previo por serie visible.
- No se implementa paginación ni histórico en la v1; el patrón de consulta está acotado por los ejercicios del día seleccionado.
