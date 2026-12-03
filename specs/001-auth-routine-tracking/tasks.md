---
description: "Task list for Gymnote v1 — auth, weekly routine and weight logging"
---

# Tasks: Gymnote v1 — Acceso, Rutina Semanal y Registro de Pesos

**Input**: Design documents from `/specs/001-auth-routine-tracking/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/feature-contracts.md, quickstart.md

**Tests**: REQUIRED. La constitución v1.0.0 (Principio V) exige tests colocalizados `*.test.ts(x)` con Vitest, React Testing Library y `user-event` (sin `fireEvent`), mockeando la capa `api/` de cada feature. Las tareas de test se escriben primero y deben fallar antes de la implementación.

**Organization**: tareas agrupadas por historia de usuario para permitir implementación y prueba independientes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: puede ejecutarse en paralelo (archivos distintos, sin dependencias de tareas incompletas)
- **[Story]**: US1 (acceso), US2 (rutina), US3 (pesos)
- Todas las descripciones incluyen rutas exactas de archivo

## Path Conventions

Proyecto único frontend: `src/` en la raíz del repositorio, con la estructura de tres capas descrita en `plan.md`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Base del proyecto, entorno tipado y cliente de datos compartido.

- [X] T001 Crear `src/index.css` con `@import "tailwindcss";` y los tokens del tema (`surface`, `surface-muted`, `border`, `brand-500/600`, `content`, `content-muted`, `radius-card`); importarlo en `src/main.tsx`.
- [X] T002 Crear `src/vite-env.d.ts` con `ImportMetaEnv` tipado para `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.
- [X] T003 Mover `src/common/lib/query-client.ts` a `src/common/query-client.ts`, actualizar el import en `src/app/providers.tsx` y eliminar el archivo antiguo.
- [X] T004 Crear `src/common/supabase/database.types.ts` con `Database.public.Tables` (Row/Insert/Update/Relationships) para las tres tablas, conforme a `data-model.md`: `routine_days.id`, `routine_days.user_id`, `routine_days.day_of_week`, `routine_days.title`, `routine_days.is_rest_day`, `routine_exercises.id`, `routine_exercises.day_id`, `routine_exercises.user_id`, `routine_exercises.name`, `routine_exercises.target_sets`, `routine_exercises.sort_order`, `weight_logs.id`, `weight_logs.exercise_id`, `weight_logs.user_id`, `weight_logs.set_number`, `weight_logs.weight_kg`, `weight_logs.logged_date`.
- [X] T005 Crear el singleton `src/common/supabase/client.ts` con `createClient<Database>`, validación de las dos variables `VITE_*` y opciones `persistSession`, `autoRefreshToken`, `detectSessionInUrl`; solo usa la clave publicable.
- [X] T006 Eliminar el placeholder vacío `src/features/workouts/.gitkeep`; la feature de esta entrega es `src/features/routine/`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Utilidades puras, UI base y helper de tests requeridos por las tres historias.

**⚠️ CRITICAL**: ninguna historia puede completarse sin esta fase.

- [X] T007 [P] Crear `src/common/lib/date.ts` con `WeekdayNumber` (1–7, lunes = 1), `getTodayIsoDate()`, `getWeekdayNumber()` y `formatShortDate()`, siguiendo `data-model.md` (`weight_logs.logged_date`, fecha local `YYYY-MM-DD`, nunca UTC).
- [X] T008 [P] Crear `src/common/lib/weight.ts` con `parseWeightInput()` y `formatWeight()` según `data-model.md` (`weight_logs.weight_kg`: ≥ 0, coma o punto, máximo 2 decimales; recorta espacios exteriores, rechaza espacios internos, vacío, negativo, texto y exceso de decimales).
- [X] T009 Añadir tests de fecha en `src/common/lib/date.test.ts`: lunes = 1, domingo = 7, fecha local cerca de medianoche y formato `YYYY-MM-DD` (depende de T007).
- [X] T010 Añadir tests de peso en `src/common/lib/weight.test.ts`: `42.5`, `42,5`, `0`, `" 42,5 "` (recorte exterior válido), `"4 2,5"` (espacio interno rechazado), vacío, negativo, texto, más de 2 decimales y redondeo de presentación (depende de T008).
- [X] T011 [P] Crear `src/common/components/Button.tsx` con variantes `primary|secondary|ghost|danger`, estado `isLoading` y área táctil mínima de 44×44 px.
- [X] T012 [P] Crear `src/common/components/Spinner.tsx` y `src/common/components/StatusMessage.tsx` con estados accesibles (`role="status"` / `role="alert"`).
- [X] T013 [P] Crear `src/common/components/TextField.tsx` con etiqueta, error accesible y props de input nativas.
- [X] T014 Añadir tests de UI base en `src/common/components/Button.test.tsx`, `src/common/components/StatusMessage.test.tsx` y `src/common/components/TextField.test.tsx` usando `user-event` (depende de T011, T012, T013).
- [X] T015 Crear `src/common/test/render.tsx` con un wrapper de `QueryClientProvider` que use un `QueryClient` nuevo (`retry: false`, `gcTime: 0`) y limpie la caché al finalizar cada test.

**Checkpoint**: utilidades, UI base y helper de tests listos; las historias pueden comenzar.

---

## Phase 3: User Story 1 - Acceso seguro a la rutina personal (Priority: P1) 🎯 MVP

**Goal**: Inicio de sesión con email/contraseña, sesión persistente, rutas privadas protegidas, redirección de autenticados y cierre de sesión con limpieza de caché.

**Independent Test**: Sin sesión, `/routine` redirige a `/login`; con credenciales válidas se llega a `/routine`; al recargar la sesión persiste; con sesión activa, `/login` redirige a `/routine`; al cerrar sesión se vuelve a `/login`, la caché queda limpia y no se filtran datos entre cuentas.

### Tests for User Story 1

> Escribir primero; deben fallar antes de la implementación.

- [X] T016 [P] [US1] Test de `authApi` en `src/features/auth/api/authApi.test.ts`: `getSession`, login correcto/incorrecto, `signOut`, mapeo seguro de errores y `subscribeToAuthChanges` con `@/common/supabase/client` mockeado.
- [X] T017 [P] [US1] Test de `useSignIn` en `src/features/auth/hooks/useSignIn.test.tsx`: éxito fija `authKeys.session()` y limpia consultas; error expone `AuthError`.
- [X] T018 [P] [US1] Test de `useSignOut` en `src/features/auth/hooks/useSignOut.test.tsx`: llama a `signOut`, ejecuta `queryClient.clear()` y fija la sesión en `null`.
- [X] T019 [P] [US1] Test de `AuthSessionSync` en `src/features/auth/components/AuthSessionSync.test.tsx`: sincroniza sesión, limpia caché en `SIGNED_OUT` y en cambio de `user.id`.
- [X] T020 [P] [US1] Tests de guardas en `src/app/guards/RequireAuth.test.tsx` y `src/app/guards/GuestOnly.test.tsx`: estados `pending`, sesión nula y sesión activa con `MemoryRouter`.
- [X] T021 [P] [US1] Test de `LoginForm` en `src/features/auth/components/LoginForm.test.tsx`: validación de email/contraseña, envío con `user-event`, estado de carga y mensaje de error genérico.
- [X] T022 [P] [US1] Test de `SignOutButton` en `src/features/auth/components/SignOutButton.test.tsx`: invoca `useSignOut`, muestra carga y no deja datos visibles.
- [X] T023 [P] [US1] Test de integración de `LoginPage` en `src/app/pages/LoginPage.test.tsx`: login exitoso redirige por sesión, error permanece en `/login` y logout limpia la caché.
- [X] T024 [P] [US1] Test de `useAuthSession` en `src/features/auth/hooks/useAuthSession.test.tsx`: key `authKeys.session()`, `staleTime: Infinity`, sesión nula, sesión activa y error.

### Implementation for User Story 1

- [X] T025 [P] [US1] Crear los tipos de auth en `src/features/auth/types/auth.ts` (`AuthUser`, `AuthSession`, `AuthCredentials`, `AuthErrorCode`, `AuthError`).
- [X] T026 [P] [US1] Crear `src/features/auth/hooks/authKeys.ts` con `authKeys.session()`.
- [X] T027 [US1] Implementar `src/features/auth/api/authApi.ts`: `getSession`, `signInWithPassword`, `signOut` y `subscribeToAuthChanges`; mensajes seguros sin revelar si el email existe (depende de T005, T025).
- [X] T028 [US1] Implementar `src/features/auth/hooks/useAuthSession.ts` con `useQuery`, `staleTime: Infinity` y `authKeys.session()` (depende de T026, T027).
- [X] T029 [US1] Implementar `src/features/auth/hooks/useSignIn.ts`: mutación, limpieza de la caché de consultas y fijado de la sesión en éxito (depende de T026, T027).
- [X] T030 [US1] Implementar `src/features/auth/hooks/useSignOut.ts`: mutación, `queryClient.clear()` y sesión `null` al finalizar (depende de T026, T027).
- [X] T031 [US1] Implementar `src/features/auth/components/AuthSessionSync.tsx`: único listener de `onAuthStateChange`, escribe la sesión en caché y limpia al cambiar de usuario o al salir (depende de T027, T028).
- [X] T032 [US1] Implementar `src/features/auth/components/LoginForm.tsx` con campos email/contraseña, validación, estados de carga y error, y áreas táctiles ≥ 44 px (depende de T011, T013, T029).
- [X] T033 [US1] Implementar `src/features/auth/components/SignOutButton.tsx` con `useSignOut`, confirmación visual y área táctil ≥ 44 px (depende de T011, T030).
- [X] T034 [US1] Implementar `src/app/guards/RequireAuth.tsx` y `src/app/guards/GuestOnly.tsx` con `Spinner` durante `pending` y `Navigate` según la sesión (depende de T012, T028).
- [X] T035 [US1] Implementar `src/app/pages/LoginPage.tsx` componiendo `LoginForm` y el layout mobile-first (depende de T032).
- [X] T036 [US1] Implementar `src/app/pages/RoutinePage.tsx` como shell autenticado con cabecera, `SignOutButton` y un placeholder de rutina que se sustituirá en US2 (depende de T033).
- [X] T037 [US1] Renombrar `src/app/router.ts` a `src/app/router.tsx` con las rutas `/login`, `/routine`, `/` y `*`, montar guardas y páginas, eliminar `src/app/App.tsx`, añadir `AuthSessionSync` a `src/app/providers.tsx` y actualizar el import en `src/main.tsx` (depende de T031, T034, T035, T036).

**Checkpoint**: US1 funciona de forma independiente; validar login, persistencia, guardas y logout antes de continuar.

---

## Phase 4: User Story 2 - Consultar la rutina semanal del día (Priority: P2)

**Goal**: Mostrar los 7 días ordenados, seleccionar el día actual por defecto, cambiar de día y ver título, descanso, ejercicios ordenados y series objetivo.

**Independent Test**: Con `fetchRoutineWeek` mockeado y una sesión simulada, `/routine` muestra lunes a domingo, selecciona el día actual con reloj fijo, cambia de día, muestra descanso y distingue un día sin ejercicios de un día de descanso.

### Tests for User Story 2

- [X] T038 [P] [US2] Test de `fetchRoutineWeek` en `src/features/routine/api/routineApi.test.ts`: mapeo de días/ejercicios, orden por `day_of_week`/`sort_order`, tolerancia a días incompletos y datos fuera de rango.
- [X] T039 [P] [US2] Test de `useRoutineWeek` en `src/features/routine/hooks/useRoutineWeek.test.tsx`: key `routineKeys.week()`, carga y error.
- [X] T040 [P] [US2] Test de `DaySelector` en `src/features/routine/components/DaySelector.test.tsx`: 7 días con etiquetas accesibles, selección y callback.
- [X] T041 [P] [US2] Test de `ExerciseCard` en `src/features/routine/components/ExerciseCard.test.tsx`: nombre, series objetivo, cero series sin filas y orden.
- [X] T042 [P] [US2] Test de `RoutineView` en `src/features/routine/components/RoutineView.test.tsx`: día actual por defecto con reloj fijo, cambio de día, descanso, día vacío y estado de error con reintento.
- [X] T043 [P] [US2] Test de integración de `RoutinePage` en `src/app/pages/RoutinePage.test.tsx`: render con sesión mockeada, siete días y cambio de día.

### Implementation for User Story 2

- [X] T044 [P] [US2] Crear los tipos de rutina en `src/features/routine/types/routine.ts` para `RoutineDay`, `RoutineExercise` y `RoutineDayWithExercises`, conforme a `data-model.md` (`routine_days.day_of_week`, `routine_days.title`, `routine_days.is_rest_day`, `routine_exercises.name`, `routine_exercises.target_sets`, `routine_exercises.sort_order`).
- [X] T045 [P] [US2] Crear `src/features/routine/hooks/routineKeys.ts` con `all` y `week` (las keys de pesos se añaden en US3).
- [X] T046 [US2] Implementar `src/features/routine/api/routineApi.ts` con `fetchRoutineWeek()`: select anidado, orden por `day_of_week` y `sort_order`, mapeo tipado y `AuthRequiredError` sin sesión (depende de T004, T044; cite `data-model.md` `routine_days.id`, `routine_days.user_id`, `routine_days.day_of_week`, `routine_exercises.id`, `routine_exercises.day_id`, `routine_exercises.user_id`, `routine_exercises.sort_order`).
- [X] T047 [US2] Implementar `src/features/routine/hooks/useRoutineWeek.ts` con `routineKeys.week()` (depende de T045, T046).
- [X] T048 [US2] Implementar `src/features/routine/components/DaySelector.tsx` con rejilla de 7 columnas, etiquetas completas accesibles y sin scroll horizontal a 360 px (depende de T044; cite `data-model.md` `routine_days.day_of_week`).
- [X] T049 [US2] Implementar `src/features/routine/components/ExerciseCard.tsx` en modo lectura: nombre y series objetivo, sin filas si `targetSets <= 0` (depende de T044; cite `data-model.md` `routine_exercises.name`, `routine_exercises.target_sets`).
- [X] T050 [US2] Implementar `src/features/routine/components/RoutineView.tsx`: merge con los 7 días canónicos, estado local del día (hoy por defecto), descanso, vacío, carga, error con reintento y orden de ejercicios (depende de T047, T048, T049; cite `data-model.md` `routine_days.title`, `routine_days.is_rest_day`).
- [X] T051 [US2] Actualizar `src/app/pages/RoutinePage.tsx` para renderizar `RoutineView` bajo la cabecera existente (depende de T036, T050).

**Checkpoint**: US1 y US2 funcionan juntas; la rutina es navegable sin registrar pesos.

---

## Phase 5: User Story 3 - Registrar el peso de cada serie (Priority: P3)

**Goal**: Fila numerada por serie, entrada decimal táctil, referencia del último peso previo, guardado explícito por fila con feedback, edición y eliminación del registro del día, en cualquier día de rutina y siempre con la fecha actual.

**Independent Test**: Con `fetchDayWeights` y las mutaciones mockeadas, se registra un peso con coma, se ve "Guardado", se recarga y persiste; se edita sin duplicar; un campo vacío se rechaza conservando el valor; se elimina y se recalcula la referencia; guardar desde un día distinto usa la fecha actual.

### Tests for User Story 3

- [X] T052 [P] [US3] Ampliar `src/features/routine/api/routineApi.test.ts` para `fetchDayWeights`: registros de hoy, previos ordenados, reducción del último por serie, sin consulta con `exerciseIds` vacío, respuesta con `weight_kg` string numérico, string inválido → error de datos y errores.
- [X] T053 [US3] Ampliar `src/features/routine/api/routineApi.test.ts` para `saveWeightLog` y `deleteWeightLog`: payload, `user_id`, `onConflict: 'exercise_id,set_number,logged_date'` (`data-model.md` `weight_logs.exercise_id`, `weight_logs.set_number`, `weight_logs.logged_date`), validación de `weight_logs.weight_kg`, fecha local y filtros de borrado (depende de T052).
- [X] T054 [P] [US3] Test de `useDayWeights` en `src/features/routine/hooks/useDayWeights.test.tsx`: key por día/fecha, `enabled` y datos.
- [X] T055 [P] [US3] Tests de `useSaveWeight` y `useDeleteWeight` en `src/features/routine/hooks/useSaveWeight.test.tsx` y `src/features/routine/hooks/useDeleteWeight.test.tsx`: invalidación del prefijo `dayWeightsRoot(dayId)` y estados de error.
- [X] T056 [P] [US3] Test de `WeightRow` en `src/features/routine/components/WeightRow.test.tsx`: `inputMode="decimal"`, coma/punto, referencia previa con fecha, vacío rechazado, guardado con feedback, error con reintento, edición, eliminación y error `AuthRequiredError` al guardar → aviso y redirección (cite `data-model.md` `weight_logs.weight_kg`, `weight_logs.set_number`, `routine_exercises.target_sets`).
- [X] T057 [P] [US3] Ampliar `src/features/routine/components/ExerciseCard.test.tsx` para verificar una `WeightRow` por serie objetivo y ninguna fila cuando `target_sets` es 0 (cite `data-model.md` `routine_exercises.target_sets`).
- [X] T058 [P] [US3] Ampliar `src/features/routine/components/RoutineView.test.tsx` para integrar pesos por día: cambio de día consulta sus ejercicios, cualquier día permite editar, la fecha guardada es la actual y error `AuthRequiredError` al cargar pesos → redirección.
- [X] T059 [P] [US3] Ampliar `src/app/pages/RoutinePage.test.tsx` con el flujo completo de registrar, editar y eliminar un peso con la API mockeada; con draft sucio, cancelar el cierre de sesión conserva la sesión y el draft, y confirmar lo descarta, ejecuta `queryClient.clear()` y redirige a `/login`.

### Implementation for User Story 3

- [X] T060 [US3] Ampliar `src/features/routine/types/routine.ts` con `WeightLog`, `PreviousWeight`, `WeightKey` y `DayWeights` (importando `WeekdayNumber` desde `src/common/lib/date.ts`, sin redefinirlo), conforme a `data-model.md` (`weight_logs.id`, `weight_logs.exercise_id`, `weight_logs.set_number`, `weight_logs.weight_kg`, `weight_logs.logged_date`).
- [X] T061 [US3] Añadir `fetchDayWeights()` a `src/features/routine/api/routineApi.ts`: consultas paralelas de hoy y previos, orden descendente, normalización de `weight_kg` con `Number()` + `Number.isFinite` y mapas `today`/`previous` (depende de T046, T060; cite `data-model.md` `weight_logs.logged_date`).
- [X] T062 [US3] Añadir `saveWeightLog()` y `deleteWeightLog()` a `src/features/routine/api/routineApi.ts`: fecha local calculada al ejecutar, upsert con `onConflict` (`data-model.md` `weight_logs.exercise_id`, `weight_logs.set_number`, `weight_logs.logged_date`, `weight_logs.user_id`), validación de `weight_logs.weight_kg` y borrado filtrado por usuario (depende de T008, T046, T060).
- [X] T063 [P] [US3] Ampliar `src/features/routine/hooks/routineKeys.ts` con `dayWeights(dayId, date)` y `dayWeightsRoot(dayId)`.
- [X] T064 [US3] Implementar `src/features/routine/hooks/useDayWeights.ts` con `enabled` y key por día/fecha (depende de T061, T063).
- [X] T065 [US3] Implementar `src/features/routine/hooks/useSaveWeight.ts` invalidando `dayWeightsRoot(dayId)` (depende de T062, T063).
- [X] T066 [US3] Implementar `src/features/routine/hooks/useDeleteWeight.ts` invalidando `dayWeightsRoot(dayId)` (depende de T062, T063).
- [X] T067 [US3] Implementar `src/features/routine/components/WeightRow.tsx`: campo decimal, referencia previa, guardar/eliminar, feedback accesible, conservación del draft ante error y sincronización sin pisar la edición (depende de T008, T011, T013, T060, T065, T066; cite `data-model.md` `weight_logs.exercise_id`, `weight_logs.set_number`, `weight_logs.weight_kg`).
- [X] T068 [US3] Actualizar `src/features/routine/components/ExerciseCard.tsx` para renderizar una `WeightRow` por serie objetivo usando los pesos del día (depende de T049, T060, T067; cite `data-model.md` `routine_exercises.target_sets`).
- [X] T069 [US3] Actualizar `src/features/routine/components/RoutineView.tsx` para consultar `useDayWeights` del día seleccionado y pasar fecha/día a `ExerciseCard` (depende de T050, T064, T068; cite `data-model.md` `weight_logs.logged_date`).
- [X] T070 [US3] Manejar `AuthRequiredError` en `RoutineView` y `WeightRow`: al detectar sesión ausente/caducada en `useDayWeights`, `useSaveWeight` o `useDeleteWeight`, mostrar aviso de sesión caducada y redirigir a `/login`; tras reautenticarse se vuelve a `/routine` (depende de T069; amplía T056 y T058).
- [X] T071 [US3] Implementar `src/common/lib/dirty-state.ts` y conectarlo: registrar/limpiar drafts por `exerciseId:setNumber` con `markDirty`, `clearDirty`, `hasDirty`, `resetDirty` y tests en `dirty-state.test.ts`; `WeightRow` marca/limpia el draft y `SignOutButton` consulta `hasDirty()` y pide confirmación (descartar o cancelar) antes de `signOut` (depende de T033, T051, T070; amplía T033 y T059).

**Checkpoint**: las tres historias funcionan juntas; registrar/editar/eliminar persiste y la referencia histórica se mantiene como el registro anterior más reciente (se recalcula al eliminar).

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Cierre de calidad, accesibilidad y validación end-to-end.

- [X] T072 Ejecutar `pnpm lint` y corregir errores de fronteras/TS en `src/` (sin desactivar reglas de `eslint-plugin-boundaries`).
- [X] T073 Ejecutar `pnpm exec tsc --noEmit` y `pnpm exec tsc -b`, y corregir todos los errores de tipos en `src/` (sin `any` ni supresiones).
- [X] T074 Ejecutar `pnpm test` y corregir los tests colocalizados de `src/` que fallen; verificar que no se use `fireEvent`.
- [X] T075 Ejecutar `pnpm build` (`tsc -b` + `vite build`) y corregir cualquier fallo de empaquetado en `src/`.
- [X] T076 [P] Auditoría mobile-first y accesibilidad en `src/features/routine/components/`, `src/features/auth/components/` y `src/common/components/`: 360 px sin scroll horizontal, objetivos ≥ 44 px, foco visible, `role="status"`/`role="alert"` y una mano.
- [X] T077 [P] Ejecutar los escenarios de `quickstart.md` con dos cuentas Supabase reales: persistencia, fecha local, cualquier día guarda hoy, aislamiento RLS, borrado, limpieza de caché al cerrar sesión, sesión caducada y aviso de cambios sin guardar; verificar además unicidad `(user_id, day_of_week)` en `routine_days`, tipos/nulabilidad y políticas RLS; registrar el resultado en la revisión.

---

## Data Model Coverage

Cada campo restringido de `data-model.md` tiene al menos una tarea implementadora que lo cita explícitamente.

| Campo canónico | Tareas que lo citan |
|----------------|---------------------|
| `routine_days.id`, `routine_days.user_id` | T004, T046 |
| `routine_days.day_of_week` | T004, T044, T046, T048 |
| `routine_days.title`, `routine_days.is_rest_day` | T004, T044, T050 |
| `routine_exercises.id`, `routine_exercises.day_id`, `routine_exercises.user_id` | T004, T046 |
| `routine_exercises.name` | T004, T044, T049 |
| `routine_exercises.target_sets` | T004, T044, T049, T056, T057, T068 |
| `routine_exercises.sort_order` | T004, T044, T046 |
| `weight_logs.id` | T004, T060 |
| `weight_logs.user_id` | T004, T062 |
| `weight_logs.exercise_id`, `weight_logs.set_number` | T004, T053, T060, T062, T067 |
| `weight_logs.weight_kg` | T004, T008, T053, T056, T060, T062, T067 |
| `weight_logs.logged_date` | T004, T007, T053, T060, T061, T062, T069 |
| Unicidad `(exercise_id, set_number, logged_date)` | T053, T062 |

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias.
- **Foundational (Phase 2)**: depende de Setup y bloquea las tres historias.
- **US1 (Phase 3)**: depende de Foundational; es el MVP.
- **US2 (Phase 4)**: depende de Foundational; se integra con US1 para navegar, pero sus componentes y tests se validan con API/sesión mockeadas.
- **US3 (Phase 5)**: depende de US2 para `ExerciseCard`/`RoutineView`; `WeightRow` y sus hooks se prueban de forma aislada.
- **Polish (Phase 6)**: depende de las historias incluidas en la entrega.

### User Story Dependencies

- **US1 (P1)**: sin dependencias de otras historias.
- **US2 (P2)**: no importa código de `auth`; usa la sesión mockeada en tests y la guarda de `app` en producción.
- **US3 (P3)**: no importa código de `auth`; usa `common/supabase` en su `api/` y la sesión mockeada en tests.

### Within Each User Story

- Tests primero, deben fallar antes de implementar.
- Tipos antes de API; API antes de hooks; hooks antes de componentes; componentes antes de la página.
- Completar y validar una historia antes de avanzar a la siguiente prioridad.

### Parallel Opportunities

- T007–T014 (utilidades y componentes base, archivos distintos); T009 depende de T007, T010 de T008 y T014 de T011–T013, por lo que los tests no pueden adelantarse a su implementación.
- Tests de US1 T016–T023 (archivos distintos).
- Implementación US1: T025/T026 en paralelo; T029/T030/T031 tras T027/T028; T032/T033/T034 en paralelo; T035/T036 en paralelo.
- Tests de US2 T038–T043 (archivos distintos).
- Tests de US3 T052–T059 (archivos distintos).
- T063 puede ejecutarse junto a T061/T062.

---

## Parallel Example: User Story 1

```bash
# Escribir primero los tests de US1 en paralelo:
Task: "authApi tests in src/features/auth/api/authApi.test.ts"
Task: "useSignIn/useSignOut tests in src/features/auth/hooks/"
Task: "guard tests in src/app/guards/"
Task: "LoginForm/SignOutButton tests in src/features/auth/components/"

# Tras tipos/API/keys, implementar en paralelo:
Task: "useSignIn.ts, useSignOut.ts and AuthSessionSync.tsx"
Task: "LoginForm.tsx, SignOutButton.tsx and guards"
```

## Parallel Example: User Story 2

```bash
Task: "fetchRoutineWeek tests in src/features/routine/api/routineApi.test.ts"
Task: "DaySelector tests in src/features/routine/components/DaySelector.test.tsx"
Task: "RoutineView tests in src/features/routine/components/RoutineView.test.tsx"
```

## Parallel Example: User Story 3

```bash
Task: "fetchDayWeights tests in src/features/routine/api/routineApi.test.ts"
Task: "WeightRow tests in src/features/routine/components/WeightRow.test.tsx"
Task: "RoutinePage weight-flow test in src/app/pages/RoutinePage.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Completar Phase 1 y Phase 2.
2. Completar US1 (T016–T037).
3. **DETENERSE Y VALIDAR**: probar login, persistencia, guardas, redirección y logout con caché limpia.
4. US1 es el MVP de acceso; el valor de producto completo requiere US2 + US3.

### Incremental Delivery

1. Setup + Foundational → base lista.
2. US1 → validar acceso y sesión (MVP).
3. US2 → validar rutina semanal.
4. US3 → validar registro de pesos completo.
5. Polish → cuatro puertas en verde y quickstart con dos cuentas.

### Parallel Team Strategy

1. El equipo completa Setup + Foundational.
2. Tras Foundational: una persona en US1, otra en US2 (con mocks) y otra en US3 (WeightRow/hooks con mocks).
3. Integrar US1+US2 antes de cerrar el flujo de pesos de US3.

---

## Notes

- [P] = archivos distintos y sin dependencias pendientes.
- Todos los tests son colocalizados; la capa `api/` de cada feature se mockea en tests de hooks/componentes/páginas.
- Prohibido `fireEvent`; usar `user-event`.
- Un `QueryClient` nuevo por test; limpiar caché, timers y mocks al finalizar.
- Verificar las cuatro puertas antes de cerrar: `pnpm lint`, `pnpm exec tsc --noEmit` + `pnpm exec tsc -b`, `pnpm test`, `pnpm build`.
- No modificar el esquema de base de datos ni usar la clave de servicio.
