# Contratos de Features — Gymnote v1

**Feature**: `001-auth-routine-tracking` | **Date**: 2026-12-03

La aplicación no expone una API pública externa. Los contratos relevantes son internos: las fronteras entre `app`, `common` y las dos features, y la interfaz que cada feature ofrece a las páginas. Cualquier cambio en rutas de módulos, firmas o query keys es un cambio de contrato y debe actualizar este documento y los tests que lo consumen.

## Reglas de dependencia

```text
app ──────────> features (auth, routine) ──────────> common
app ──────────> common
common ──x──> features | app
features ──x──> otras features | app
```

- Solo `src/app` compone `auth` y `routine` en una misma pantalla.
- `routine` no importa `auth`; obtiene la identidad desde `src/common/supabase/client.ts` dentro de su capa `api/`.
- `src/common/test/render.tsx` es el único helper compartido de tests, para que las features no importen de `app`.

## `src/common` — contratos compartidos

### Supabase

```ts
// src/common/supabase/client.ts
export const supabase: SupabaseClient<Database>
```

- Lee `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Falla al inicializar con un mensaje claro si faltan.
- Prohibido importarlo desde componentes o páginas; solo desde `features/*/api/*`.

### Query client

```ts
// src/common/query-client.ts
export const queryClient: QueryClient
```

- Instancia única; `staleTime` por defecto 60 s, `retry: 1`.
- `queryClient.clear()` es obligatorio al cerrar sesión y al cambiar de usuario.

### Utilidades

```ts
// src/common/lib/date.ts
export type WeekdayNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7
export function getTodayIsoDate(): string            // YYYY-MM-DD local
export function getWeekdayNumber(date: Date): WeekdayNumber // lunes = 1
export function formatShortDate(isoDate: string): string    // es-ES

// src/common/lib/weight.ts
export type WeightParseResult =
  | { ok: true; value: number }
  | { ok: false; error: 'empty' | 'format' | 'negative' | 'precision' }

export function parseWeightInput(raw: string): WeightParseResult
export function formatWeight(value: number): string  // coma decimal, ≤ 2 decimales
```

### UI base

```ts
// src/common/components
type ButtonProps = {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'md' | 'lg'
  isLoading?: boolean
} & React.ButtonHTMLAttributes<HTMLButtonElement>

type TextFieldProps = {
  label: string
  error?: string
} & React.InputHTMLAttributes<HTMLInputElement>
```

Todos los controles interactivos deben ofrecer un área táctil mínima de 44×44 px.

## `src/features/auth` — contrato público

### Tipos (`types/auth.ts`)

```ts
export type AuthUser = { id: string; email: string }
export type AuthSession = { user: AuthUser }
export type AuthCredentials = { email: string; password: string }
export type AuthErrorCode = 'invalid_credentials' | 'network' | 'unknown'
export class AuthError extends Error {
  readonly code: AuthErrorCode
}
```

### API (`api/authApi.ts`)

| Función | Firma | Contrato |
|---------|-------|----------|
| `getSession` | `() => Promise<AuthSession \| null>` | Lee la sesión local; no lanza por ausencia |
| `signInWithPassword` | `(credentials: AuthCredentials) => Promise<AuthSession>` | Lanza `AuthError`; mensaje seguro |
| `signOut` | `() => Promise<void>` | Cierra la sesión local/remota |
| `subscribeToAuthChanges` | `(listener: (session: AuthSession \| null) => void) => () => void` | Devuelve `unsubscribe`; único listener permitido |

Prohibido que componentes o páginas importen `authApi` directamente salvo los hooks y `AuthSessionSync` dentro de la propia feature.

### Hooks (`hooks/`)

```ts
export const authKeys = {
  session: () => ['auth', 'session'] as const,
}

export function useAuthSession(): UseQueryResult<AuthSession | null>
export function useSignIn(): UseMutationResult<AuthSession, AuthError, AuthCredentials>
export function useSignOut(): UseMutationResult<void, Error, void>
```

- `useAuthSession`: `staleTime: Infinity`; la caché se actualiza por `AuthSessionSync`.
- `useSignIn`: en éxito limpia la caché de consultas (`queryClient.getQueryCache().clear()`) y fija la sesión; en error expone `AuthError`.
- `useSignOut`: en éxito o error definitivo ejecuta `queryClient.clear()` y fija `null`.

### Componentes (`components/`)

```ts
export function LoginForm(): JSX.Element
export function SignOutButton(): JSX.Element
export function AuthSessionSync(): null
```

- `LoginForm` usa `useSignIn`, valida email/contraseña y muestra error genérico.
- `SignOutButton` usa `useSignOut`; debe ser alcanzable con una mano y mostrar estado de carga.
- `AuthSessionSync` no renderiza UI; se monta una vez en `AppProviders`.

## `src/features/routine` — contrato público

### Tipos (`types/routine.ts`)

Ver `data-model.md` (`WeekdayNumber`, `RoutineDay`, `RoutineExercise`, `RoutineDayWithExercises`, `WeightLog`, `PreviousWeight`, `WeightKey`, `DayWeights`).

### API (`api/routineApi.ts`)

| Función | Firma | Contrato |
|---------|-------|----------|
| `fetchRoutineWeek` | `() => Promise<RoutineDayWithExercises[]>` | Días del usuario con ejercicios ordenados; tolera días incompletos |
| `fetchDayWeights` | `(input: { dayId: string; exerciseIds: string[]; date: string }) => Promise<DayWeights>` | Registros de hoy + último previo por serie; `[]` sin consultar si `exerciseIds` está vacío |
| `saveWeightLog` | `(input: { exerciseId: string; setNumber: number; weightKg: number }) => Promise<WeightLog>` | Valida, calcula la fecha local en el momento de la llamada y hace upsert por `(exercise_id, set_number, logged_date)` |
| `deleteWeightLog` | `(input: { exerciseId: string; setNumber: number }) => Promise<void>` | Calcula la fecha local en el momento de la llamada y elimina solo ese registro del usuario |

Todas las funciones resuelven el usuario con `supabase.auth.getSession()` y lanzan `AuthRequiredError` si no hay sesión. RLS es la barrera final.

### Query keys

```ts
export const routineKeys = {
  all: ['routine'] as const,
  week: () => ['routine', 'week'] as const,
  dayWeights: (dayId: string, date: string) =>
    ['routine', 'weights', dayId, date] as const,
  dayWeightsRoot: (dayId: string) =>
    ['routine', 'weights', dayId] as const,
}
```

`dayWeightsRoot` es la key de prefijo que se invalida tras guardar o eliminar; cubre cualquier fecha y mantiene la selectividad por día de rutina.

### Hooks (`hooks/`)

```ts
export type SaveWeightVariables = {
  exerciseId: string
  setNumber: number
  weightKg: number
}

export type DeleteWeightVariables = {
  exerciseId: string
  setNumber: number
}

export function useRoutineWeek(): UseQueryResult<RoutineDayWithExercises[]>
export function useDayWeights(input: {
  dayId: string
  exerciseIds: string[]
  date: string
  enabled: boolean
}): UseQueryResult<DayWeights>

export function useSaveWeight(input: {
  dayId: string
}): UseMutationResult<WeightLog, Error, SaveWeightVariables>

export function useDeleteWeight(input: {
  dayId: string
}): UseMutationResult<void, Error, DeleteWeightVariables>
```

- `useDayWeights` usa `enabled` para no consultar días de descanso, sin ejercicios o sin registro de rutina.
- Ambas mutaciones invalidan únicamente el prefijo `routineKeys.dayWeightsRoot(dayId)` en `onSuccess`; la fecha real se calcula dentro de la API al ejecutar la mutación.
- Cada `WeightRow` instancia su propia mutación para aislar `isPending`/`error` por fila.

### Componentes (`components/`)

```ts
export function RoutineView(): JSX.Element
```

`RoutineView` compone internamente:

```ts
export function DaySelector(props: {
  selected: WeekdayNumber
  onSelect: (day: WeekdayNumber) => void
  days: RoutineDayWithExercises[]
}): JSX.Element

export function ExerciseCard(props: {
  exercise: RoutineExercise
  weights: DayWeights
  date: string
  dayId: string
}): JSX.Element

export function WeightRow(props: {
  exerciseId: string
  setNumber: number
  targetSets: number
  todayLog?: WeightLog
  previous?: PreviousWeight
  dayId: string
  date: string
}): JSX.Element
```

Contrato de UI:
- `DaySelector` siempre muestra los 7 días, lunes a domingo, con etiqueta corta y `aria-label` completo; sin scroll horizontal a 360 px.
- `ExerciseCard` muestra nombre y series objetivo; no genera filas si `targetSets <= 0`.
- `WeightRow` numera la serie, usa `inputMode="decimal"`, muestra la referencia previa con fecha, un botón de guardar y otro de eliminar (solo si hay registro de hoy).
- Estados accesibles: `Guardando…`, `Guardado` (`role="status"`), error (`role="alert"`) con reintento.

## `src/app` — contrato de composición

### Rutas

| Ruta | Guarda | Contenido |
|------|--------|-----------|
| `/login` | `GuestOnly` | `LoginPage` → `LoginForm` |
| `/routine` | `RequireAuth` | `RoutinePage` → `SignOutButton` + `RoutineView` |
| `/` | — | `<Navigate to="/routine" replace />` |
| `*` | — | `<Navigate to="/routine" replace />` |

### Guardas

```ts
export function RequireAuth(props: { children: ReactNode }): JSX.Element
export function GuestOnly(props: { children: ReactNode }): JSX.Element
```

- `RequireAuth`: sesión `pending` ⇒ `Spinner`; `null` ⇒ `/login`; sesión ⇒ children.
- `GuestOnly`: sesión `pending` ⇒ `Spinner`; sesión ⇒ `/routine`; `null` ⇒ children.
- Nunca renderizan contenido privado antes de resolver la sesión.

### Providers

```ts
// src/app/providers.tsx
<QueryClientProvider client={queryClient}>
  <AuthSessionSync />
  {children}
</QueryClientProvider>
```

## Matriz de invalidación

| Evento | Query afectada | Acción |
|--------|----------------|--------|
| Guardar peso | `routineKeys.dayWeightsRoot(dayId)` | `invalidateQueries` |
| Eliminar peso | `routineKeys.dayWeightsRoot(dayId)` | `invalidateQueries` |
| Iniciar sesión | Caché de consultas | Limpiar consultas + fijar `authKeys.session()` |
| Cerrar sesión | Toda la caché | `clear()` + fijar `authKeys.session()` en `null` |
| Cambio de `user.id` | Toda la caché | `clear()` + fijar la nueva sesión |
| Consultar rutina | `routineKeys.week()` | Sin invalidación al guardar pesos |

## Contrato de testing (mocks)

| Módulo mockeado | Usado por | Verificación |
|-----------------|-----------|--------------|
| `@/features/auth/api/authApi` | Tests de guardas, login, logout, páginas | `getSession`, `signInWithPassword`, `signOut`, `subscribeToAuthChanges` |
| `@/features/routine/api/routineApi` | Tests de rutina y pesos | `fetchRoutineWeek`, `fetchDayWeights`, `saveWeightLog`, `deleteWeightLog` |
| `@/common/supabase/client` | Tests de API | Builder encadenable (`from`, `select`, `eq`, `lt`, `in`, `order`, `upsert`, `delete`) |

Reglas:
- Un `QueryClient` nuevo por test, `retry: false`, `gcTime: 0`.
- Todas las interacciones con `user-event`; `fireEvent` prohibido.
- Relojes fijos con `vi.setSystemTime`; `userEvent.setup({ advanceTimers })` cuando se usen timers falsos.
- Al terminar cada test: `queryClient.clear()`, `vi.useRealTimers()`, `vi.restoreAllMocks()`.
