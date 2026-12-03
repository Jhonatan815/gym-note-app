# Implementation Plan: Gymnote v1 — Acceso, Rutina Semanal y Registro de Pesos

**Branch**: `001-auth-routine-tracking` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-auth-routine-tracking/spec.md`

**Status**: Listo para implementación (2026-12-03)

## Summary

Entregar la v1 de Gymnote como una SPA mobile-first con tres incrementos independientes y acumulativos:

1. **Acceso** (feature `auth`): inicio de sesión email/contraseña, sesión persistente, guardas de ruta y cierre de sesión con limpieza total de la caché de TanStack Query.
2. **Rutina semanal** (feature `routine`): los siete días ordenados, día actual seleccionado por defecto, título, descanso y ejercicios con series objetivo.
3. **Registro de pesos** (misma feature `routine`): fila por serie con entrada decimal táctil, referencia del último peso previo, guardado explícito por fila con feedback, edición del registro del día y eliminación explícita.

La implementación respeta la arquitectura de la constitución v1.0.0: `src/app` compone rutas, providers y páginas; `src/common` aloja el cliente Supabase singleton, `query-client.ts`, utilidades puras, tipos de base de datos y UI base; `src/features/auth` y `src/features/routine` son independientes entre sí y solo dependen de `common`. Todo acceso a Supabase vive en `api/` y se consume mediante hooks de TanStack Query. El esquema PostgreSQL ya existe y no se modifica en esta entrega.

Decisiones clave: sesión sincronizada a la caché de TanStack Query mediante un único listener de eventos de auth; cliente Supabase tipado con un `Database` escrito a mano para evitar `any`; fechas calculadas en hora local (nunca con `toISOString`); guardado por fila con mutación aislada por componente; e invalidación selectiva por día mediante prefijo de query key.

## Technical Context

**Language/Version**: TypeScript ~6.0.3 (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), React 19.3, JSX `react-jsx`.

**Primary Dependencies**: `react-router-dom` 7.18 (`createBrowserRouter`), `@tanstack/react-query` 5.108, `@supabase/supabase-js` 2.119, `tailwindcss` 4.3 + `@tailwindcss/vite`, `lucide-react` 1.77. Testing: `vitest` 5.1, `@testing-library/react` 16.3, `@testing-library/user-event` 14.6, `jsdom` 31.

**Storage**: Supabase PostgreSQL remoto con tres tablas existentes (`routine_days`, `routine_exercises`, `weight_logs`) protegidas por RLS `auth.uid() = user_id`. Autenticación gestionada por Supabase Auth con persistencia local de sesión.

**Testing**: Vitest en entorno `jsdom`, React Testing Library y `user-event`. Tests colocalizados `*.test.ts(x)`; la capa `api/` de cada feature se mockea con `vi.mock` para los tests de hooks, componentes, guardas y páginas. Utilidades compartidas de render en `src/common/test/`.

**Target Platform**: Web móvil (SPA) en navegadores modernos; layout funcional desde 360 px de ancho, uso principal con una mano en el gimnasio.

**Project Type**: Proyecto único frontend (Vite + React). Sin backend propio: Supabase es la única fuente de datos.

**Performance Goals**: inicio de sesión → rutina visible en < 30 s en condiciones habituales (SC-001); feedback de guardado < 1 s tras confirmar (SC-003); consultas de rutina y pesos en paralelo, sin cascadas; interacción a 60 fps.

**Constraints**: sin `any` ni supresiones de tipos; fronteras de `eslint-plugin-boundaries` sin excepciones; solo clave publicable de Supabase en el bundle; RLS como última barrera de aislamiento; mobile-first con objetivos táctiles ≥ 44×44 px; `pnpm` como único gestor; prohibido `fireEvent`; las cuatro puertas de calidad en verde antes de cerrar.

**Scale/Scope**: una rutina semanal fija por cuenta (7 días, ~4–10 ejercicios por día, ~3–5 series por ejercicio); 3 rutas (`/login`, `/routine`, redirecciones); los registros de peso crecen a razón de ~350 filas por cuenta y año. El cálculo del último peso previo se resuelve en cliente sobre los registros de los ejercicios del día visible, acotado y suficiente para esta escala; si el volumen creciera, se evaluaría una vista/RPC sin cambiar el contrato de la UI.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Puerta | Regla constitucional | Cómo la cumple el plan | Estado |
|--------|----------------------|------------------------|--------|
| I. Fronteras | `features` no importa de otra feature ni de `app`; `common` no importa de `features`/`app`; `app` compone | `auth` y `routine` no se importan entre sí; `routine` obtiene el usuario vía `common/supabase` en su `api/`; solo `app` importa ambas features; utilidades de test compartidas viven en `common` | PASS |
| II. Datos | Supabase solo en `features/<dominio>/api/`; UI vía hooks; singleton; `queryClient.clear()` al salir | Toda consulta/mutación en `authApi.ts` y `routineApi.ts`; componentes consumen hooks; un único cliente en `src/common/supabase/client.ts`; `useSignOut` y el listener de auth limpian la caché | PASS |
| III. TypeScript | Sin `any`, sin `@ts-ignore`/`@ts-expect-error`; datos externos estrechados | Cliente `createClient<Database>` con tipos de fila/insert/update escritos a mano; mapeo explícito de respuestas a tipos de dominio; validación de pesos con `unknown` y guardas | PASS |
| IV. Mobile-first | ≥ 44 px, una mano, `inputMode="decimal"`, mínimo de toques, 360 px | Selector semanal en rejilla de 7 columnas sin scroll horizontal; botones de 44 px; guardado en 3 interacciones (enfocar, escribir, guardar); layout de una columna | PASS |
| V. Testing | Colocalizado, Vitest + RTL + `user-event`, sin `fireEvent`, cuatro puertas | Tests junto a cada hook/componente/guarda; `api/` mockeada; render helper en `common`; `pnpm lint`, `pnpm exec tsc --noEmit` + `pnpm exec tsc -b`, `pnpm test` y `pnpm build` | PASS |
| Seguridad | Solo clave publicable; RLS `auth.uid() = user_id` | `VITE_SUPABASE_PUBLISHABLE_KEY` únicamente; nunca service role; RLS del esquema existente; consultas y escrituras incluyen `user_id` del usuario autenticado | PASS |

**Post-diseño (Phase 1)**: las fronteras, el flujo de datos, el tipado y las estrategias de test descritas en `research.md`, `data-model.md` y `contracts/` mantienen las seis puertas en PASS. No hay violaciones que justificar; `Complexity Tracking` queda vacío.

## Project Structure

### Documentation (this feature)

```text
specs/001-auth-routine-tracking/
├── plan.md                      # Este archivo
├── research.md                  # Phase 0: decisiones técnicas
├── data-model.md                # Phase 1: tablas, tipos y validaciones
├── quickstart.md                # Phase 1: validación end-to-end
├── contracts/
│   └── feature-contracts.md     # Phase 1: contratos entre features y API interna
├── checklists/
│   └── requirements.md          # Calidad de la especificación
├── spec.md                      # Especificación clarificada
└── tasks.md                     # Phase 2: plan de implementación (77 tareas)
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── guards/
│   │   ├── GuestOnly.tsx            # Redirige a /routine si hay sesión
│   │   ├── GuestOnly.test.tsx
│   │   ├── RequireAuth.tsx          # Redirige a /login si no hay sesión
│   │   └── RequireAuth.test.tsx
│   ├── pages/
│   │   ├── LoginPage.tsx            # Compone LoginForm de auth
│   │   ├── LoginPage.test.tsx
│   │   ├── RoutinePage.tsx          # Cabecera + SignOutButton + RoutineView
│   │   └── RoutinePage.test.tsx
│   ├── test/
│   │   └── setup.ts                 # Ya existe: jest-dom
│   ├── providers.tsx                # QueryClientProvider + AuthSessionSync
│   └── router.tsx                   # Se renombra desde router.ts
│
├── common/
│   ├── components/
│   │   ├── Button.tsx
│   │   ├── Spinner.tsx
│   │   ├── StatusMessage.tsx
│   │   ├── TextField.tsx
│   │   └── *.test.tsx
│   ├── lib/
│   │   ├── date.ts                  # Fecha local ISO y día de semana
│   │   ├── date.test.ts
│   │   ├── dirty-state.ts           # Registro de drafts sin guardar por fila
│   │   ├── dirty-state.test.ts
│   │   ├── weight.ts                # Parseo/validación de kg
│   │   └── weight.test.ts
│   ├── supabase/
│   │   ├── client.ts                # Singleton tipado
│   │   └── database.types.ts        # Database escrita a mano (3 tablas)
│   ├── test/
│   │   └── render.tsx               # Wrapper de QueryClient para tests
│   └── query-client.ts              # Movido desde common/lib/query-client.ts
│
├── features/
│   ├── auth/
│   │   ├── api/
│   │   │   ├── authApi.ts           # getSession, signIn, signOut, subscribe
│   │   │   └── authApi.test.ts
│   │   ├── components/
│   │   │   ├── AuthSessionSync.tsx  # Único listener de auth → caché
│   │   │   ├── AuthSessionSync.test.tsx
│   │   │   ├── LoginForm.tsx
│   │   │   ├── LoginForm.test.tsx
│   │   │   ├── SignOutButton.tsx
│   │   │   └── SignOutButton.test.tsx
│   │   ├── hooks/
│   │   │   ├── authKeys.ts
│   │   │   ├── useAuthSession.ts
│   │   │   ├── useSignIn.ts
│   │   │   ├── useSignIn.test.tsx
│   │   │   ├── useSignOut.ts
│   │   │   └── useSignOut.test.tsx
│   │   └── types/auth.ts
│   │
│   └── routine/
│       ├── api/
│       │   ├── routineApi.ts        # Rutina, pesos del día, upsert, delete
│       │   └── routineApi.test.ts
│       ├── components/
│       │   ├── DaySelector.tsx
│       │   ├── DaySelector.test.tsx
│       │   ├── ExerciseCard.tsx
│       │   ├── ExerciseCard.test.tsx
│       │   ├── RoutineView.tsx
│       │   ├── RoutineView.test.tsx
│       │   ├── WeightRow.tsx
│       │   └── WeightRow.test.tsx
│       ├── hooks/
│       │   ├── routineKeys.ts
│       │   ├── useRoutineWeek.ts
│       │   ├── useDayWeights.ts
│       │   ├── useDayWeights.test.tsx
│       │   ├── useSaveWeight.ts
│       │   ├── useSaveWeight.test.tsx
│       │   ├── useDeleteWeight.ts
│       │   └── useDeleteWeight.test.tsx
│       └── types/routine.ts
│
├── index.css                        # Tailwind v4 + tokens del tema (falta hoy)
├── main.tsx                         # Importa index.css
└── vite-env.d.ts                    # Tipado de import.meta.env

# Eliminar
src/app/App.tsx                      # Reemplazado por páginas y router
src/common/lib/query-client.ts       # Se mueve a src/common/query-client.ts
src/features/workouts/.gitkeep       # Placeholder; la feature es routine
```

**Structure Decision**: se mantiene el proyecto único existente con las tres capas de la constitución. `src/app` conserva router, providers, guardas y páginas; no se crean páginas dentro de las features. `src/features/auth` y `src/features/routine` se comunican solo a través de `common`; `app` es el único punto que las compone. `src/common/test/render.tsx` existe para que los tests de features no importen desde `app`.

## Design Decisions

### Sesión y caché

- `useAuthSession` es una `useQuery` con `queryKey: authKeys.session()` y `staleTime: Infinity`; `getSession()` lee la sesión local de Supabase.
- `AuthSessionSync` (montado una vez en `AppProviders`) se suscribe a `onAuthStateChange` y escribe la sesión mapeada en la caché. Es el único listener.
- Al evento `SIGNED_OUT` o cuando cambia el `user.id`, limpia `queryClient.clear()` y vuelve a fijar la sesión (o `null`). `useSignOut` también limpia tras `signOut()` para cubrir el flujo explícito.
- `useSignIn` limpia la caché de consultas (`queryClient.getQueryCache().clear()`) antes de fijar la sesión, sin borrar la mutación en curso.
- Las guardas muestran un estado de carga mientras la sesión está `pending`; nunca renderizan contenido privado antes de resolverla.
- `LoginForm` muestra mensajes genéricos (`Email o contraseña incorrectos`, `No se pudo conectar`) sin revelar si el email existe.

### Sesión caducada y cambios sin guardar

- `routineApi` y `authApi` exponen `AuthRequiredError` cuando no hay sesión utilizable; las consultas y mutaciones no silencian ese error.
- `RoutineView` y `WeightRow` detectan `AuthRequiredError` en `useDayWeights`, `useSaveWeight` o `useDeleteWeight`: muestran un `role="alert"` de sesión caducada y navegan a `/login` conservando `state.from = '/routine'`; tras reautenticarse, la guarda devuelve a `/routine`.
- `src/common/lib/dirty-state.ts` mantiene un registro en memoria por clave `exerciseId:setNumber` con `markDirty`, `clearDirty`, `hasDirty` y `resetDirty`. `WeightRow` marca al editar y limpia al guardar, eliminar o restaurar el valor guardado; el registro se reinicia al cerrar sesión.
- `SignOutButton` consulta `hasDirty()`: si hay drafts sin guardar pide confirmación explícita (descartar cambios y salir / cancelar). Solo confirmar ejecuta `signOut()` y `queryClient.clear()`; cancelar mantiene sesión, caché y drafts.

### Acceso a datos

- `src/common/supabase/client.ts` instancia `createClient<Database>` con `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true` y valida las variables de entorno con un error claro.
- `database.types.ts` declara `Database.public.Tables` para las tres tablas (Row/Insert/Update/Relationships). Se regenerará con `supabase gen types` cuando haya acceso al CLI; mientras tanto, el tipo escrito a mano elimina `any` y documenta el contrato.
- `routineApi.ts` resuelve el `user_id` con `requireUserId()` a partir de la sesión local (sin llamada extra a `getUser`); RLS es la barrera de seguridad y las escrituras incluyen `user_id`.
- `fetchRoutineWeek()` obtiene días con sus ejercicios anidados y ordena por `day_of_week` y `sort_order`; la UI mergea siempre con los siete días canónicos para tolerar datos incompletos.
- `fetchDayWeights({ dayId, exerciseIds, date })` ejecuta en paralelo (a) registros de hoy y (b) registros anteriores de los ejercicios del día, ordenados por fecha descendente, y reduce en cliente el último por `(exercise_id, set_number)`. `weight_kg` se normaliza con `Number()` y se valida con `Number.isFinite` antes de exponerlo al dominio.
- `saveWeightLog` calcula la fecha local en el momento de la llamada y usa `upsert` con `onConflict: 'exercise_id,set_number,logged_date'`; `deleteWeightLog` calcula también la fecha al ejecutarse y filtra por ejercicio, serie, fecha y usuario.

### Query keys e invalidación

```text
authKeys.session()                       → ['auth', 'session']
routineKeys.week()                       → ['routine', 'week']
routineKeys.dayWeights(dayId, date)      → ['routine', 'weights', dayId, date]
routineKeys.dayWeightsRoot(dayId)        → ['routine', 'weights', dayId]
```

- Guardar o eliminar invalida solo el prefijo `routineKeys.dayWeightsRoot(dayId)` del día afectado.
- Cerrar sesión o cambiar de cuenta limpia toda la caché.
- Iniciar sesión limpia solo las consultas antes de fijar la nueva sesión.
- La rutina semanal es estable durante la sesión (`staleTime` alto); no se invalida al guardar pesos.

### UI mobile-first

- Rejilla semanal de 7 columnas con etiquetas cortas (`L M X J V S D`) y `aria-label` completo; sin scroll horizontal a 360 px.
- Objetivos táctiles de 44 px como mínimo, foco visible y contraste suficiente.
- Campos de peso como `<input type="text" inputMode="decimal" enterKeyHint="done">` para aceptar coma o punto de forma uniforme; el parseo normaliza a número y valida ≥ 0, máximo 2 decimales.
- Botón de guardar por fila con estados `Guardando…`, `Guardado` (`role="status"`) y error (`role="alert"`) con reintento. Botón de eliminar visible solo cuando existe registro de hoy.
- `RoutineView` mantiene el día seleccionado en estado local inicializado con el día actual; al cambiar de día se consultan los pesos de ese día.
- Los días de descanso y los días sin ejercicios tienen mensajes diferenciados; un día sin registro en `routine_days` se muestra como día sin rutina configurada.

### Fechas

- `getTodayIsoDate()` compone `YYYY-MM-DD` con `getFullYear/getMonth/getDate` locales, nunca `toISOString().slice(0, 10)`, para respetar la medianoche local (edge case de la spec).
- `getWeekdayNumber()` mapea lunes = 1 … domingo = 7, independiente de `Date.getDay()` (0 = domingo).
- `WeekdayNumber` se define en `src/common/lib/date.ts` y lo importan tanto la UI como los tipos de `routine`; `common` no depende de ninguna feature.
- La fecha de guardado y de eliminación se calcula dentro de la API en el momento de la mutación, no al montar la vista; así una sesión abierta antes de medianoche guarda con la fecha real (clarificación 2 y edge case).

### Testing

- Tests de API: mockean `@/common/supabase/client` con un builder encadenable; verifican filtros, orden, `onConflict`, mapeo y errores.
- Tests de hooks/componentes/guardas/páginas: mockean `@/features/auth/api/authApi` o `@/features/routine/api/routineApi`; renderizan con un `QueryClient` nuevo (`retry: false`, `gcTime: 0`) provisto por `src/common/test/render.tsx`.
- `user-event` para todas las interacciones; relojes falsos (`vi.setSystemTime`) para día actual y fechas, con `advanceTimers` configurado en `userEvent.setup`.
- Casos obligatorios: guardas con sesión/nula/cargando; login válido/error; siete días y orden; día actual por defecto con reloj fijo; descanso; día vacío; referencia previa y ausencia de referencia; guardado con coma y punto; vacío rechazado; error con reintento; edición sin duplicar; eliminación; cualquier día guarda con fecha actual; logout limpia caché y redirige; sesión caducada redirige a `/login`; aviso de cambios sin guardar al cerrar sesión.

### Puesta en marcha del proyecto

- Añadir `src/index.css` con `@import "tailwindcss";` y los tokens usados por los componentes existentes (`surface`, `surface-muted`, `border`, `brand-500/600`, `content`, `content-muted`, radio `card`), e importarlo desde `main.tsx`.
- Añadir `src/vite-env.d.ts` con `ImportMetaEnv` tipado para las dos variables de Supabase.
- Mover `query-client.ts` a `src/common/query-client.ts` y actualizar `providers.tsx`; eliminar el scaffold `App.tsx`.
- Renombrar `router.ts` a `router.tsx` por el uso de JSX en rutas y guardas.

### Puertas de calidad

- `pnpm lint`: fronteras y reglas de React/TS sin errores (el aviso de deprecación de `boundaries/no-private` no bloquea; se puede migrar después).
- `pnpm exec tsc -b` es la verificación efectiva de `src/` con las referencias de proyecto; `pnpm exec tsc --noEmit` se ejecuta además para cumplir la puerta literal. El plan de tareas debe dejar constancia de que el comando raíz sin `-b` no inspecciona archivos.
- `pnpm test` y `pnpm build` en verde antes de cerrar cada incremento.

## Implementation Phases

1. **Fundaciones** — `index.css` + tokens, `vite-env.d.ts`, `database.types.ts`, `supabase/client.ts`, mover `query-client.ts`, `common` UI base y utilidades `date`/`weight` con tests.
2. **Auth vertical** — `authApi`, `authKeys`, `useAuthSession`, `useSignIn`, `useSignOut`, `AuthSessionSync`, `LoginForm`, `SignOutButton`, guardas, páginas `LoginPage`/`RoutinePage` y router; tests de guardas, login y logout.
3. **Rutina de solo lectura** — `routineApi.fetchRoutineWeek`, `useRoutineWeek`, `DaySelector`, `ExerciseCard`, `RoutineView`, estados de descanso/vacío/carga/error; tests de los siete días y selección por defecto.
4. **Registro de pesos** — `fetchDayWeights`, `useDayWeights`, `useSaveWeight`, `useDeleteWeight`, `WeightRow`; referencia previa, validación, guardado/edición/eliminación con feedback; tests con API mockeada.
5. **Cierre** — pulido mobile-first y accesibilidad, escenarios end-to-end de `quickstart.md`, y ejecución de las cuatro puertas.

## Complexity Tracking

> Sin violaciones constitucionales que justificar.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |
