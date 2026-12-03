# Research — Gymnote v1 (Auth, Rutina Semanal y Registro de Pesos)

**Feature**: `001-auth-routine-tracking` | **Date**: 2026-12-03 | **Plan**: [plan.md](./plan.md)

Esta fase resuelve las decisiones técnicas necesarias para implementar la spec sin decisiones abiertas. No se modificó el esquema de base de datos: las tablas ya existen.

## 1. Estado de sesión: TanStack Query + un único listener de auth

**Decision**: La sesión se expone como una `useQuery` (`authKeys.session()`, `staleTime: Infinity`) cuyo `queryFn` lee `supabase.auth.getSession()`. Un componente sin UI, `AuthSessionSync`, montado una sola vez en `AppProviders`, se suscribe a `supabase.auth.onAuthStateChange`, mapea la sesión a un tipo de dominio y la escribe con `queryClient.setQueryData`. En `SIGNED_OUT` o cambio de `user.id` limpia la caché (`queryClient.clear()`) antes de fijar la nueva sesión. `useSignOut` repite la limpieza tras el `signOut` explícito.

**Rationale**: TanStack Query ya es la fuente de estado del servidor; usar la misma caché evita un contexto paralelo y garantiza que guardas y páginas reaccionen al mismo estado. Un solo listener evita subscripciones duplicadas y condiciones de carrera. Limpiar la caché en el cambio de usuario cumple FR-007 y SC-005.

**Alternatives considered**:
- Contexto React con `useState` + listener: duplicaría estado, exigiría sincronización manual con la caché y no cumple el principio II de consumo vía hooks de TanStack Query.
- Llamar a `getSession()` en cada guarda: produce parpadeos y llamadas redundantes; no reacciona a cambios externos (otra pestaña, refresh de token).
- Suscribirse en cada hook: multiplica listeners y la lógica de limpieza de caché.

## 2. Cliente Supabase tipado sin `any`

**Decision**: `src/common/supabase/client.ts` usa `createClient<Database>(url, publishableKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })`. `src/common/supabase/database.types.ts` declara a mano `Database.public.Tables` para `routine_days`, `routine_exercises` y `weight_logs`, con `Row`, `Insert`, `Update` y `Relationships`. Cuando haya acceso al CLI de Supabase se regenerará con `supabase gen types typescript` y se sustituirá el archivo manteniendo el mismo export.

**Rationale**: el cliente sin genéricos devuelve datos con tipos permisivos y facilita que se cuele `any` implícito. Un `Database` tipado hace que los `select`, `insert`, `upsert` y filtros se validen en compilación, cumple el principio III y documenta el contrato real.

**Alternatives considered**:
- Castear cada respuesta con `as RoutineDay[]`: oculta desajustes y no aporta seguridad.
- Usar `any` localizado: prohibido por la constitución.
- Generar tipos desde el remoto ahora: no hay credenciales de CLI/DB en el entorno; el tipo manual es equivalente para las tres tablas y se reemplaza después.

**Risk**: los tipos SQL exactos (`uuid`, `smallint`, `numeric`, nulabilidad) deben verificarse contra el proyecto Supabase. El plan asume `weight_kg numeric`, `logged_date date`, `id uuid` con default y FKs `routine_exercises.day_id → routine_days.id` y `weight_logs.exercise_id → routine_exercises.id`.

## 3. Lectura de la rutina semanal

**Decision**: `fetchRoutineWeek()` ejecuta un `select` anidado de `routine_days` con `routine_exercises(...)`, ordena por `day_of_week` y por `sort_order` de la tabla referenciada, y mapea a `RoutineDayWithExercises`. La UI no depende de que existan las siete filas: siempre renderiza lunes a domingo y muestra estado "sin rutina configurada" para los días ausentes.

**Rationale**: una sola petición trae todo lo necesario para la vista; ordenar en servidor evita lógica duplicada; el merge con los siete días canónicos cumple FR-009 y el caso límite de rutina incompleta.

**Alternatives considered**:
- Dos consultas en paralelo y join en cliente: válido, pero más código y un round trip adicional.
- Confiar en el orden de llegada: PostgREST no garantiza orden sin `order`.

## 4. Último peso previo y registros del día

**Decision**: `fetchDayWeights(dayId, exerciseIds, date)` lanza en paralelo:
1. registros con `logged_date = date` para los `exerciseIds` del día visible;
2. registros con `logged_date < date` para esos mismos ejercicios, ordenados por `logged_date` descendente.

Reduce en cliente y construye dos mapas indexados por `${exerciseId}:${setNumber}`: `today` y `previous` (el primero encontrado por clave, con su fecha). Devuelve `DayWeights { today: WeightLog[]; previous: PreviousWeight[] }`. Si no hay ejercicios, no consulta.

**Rationale**: el esquema no incluye una vista/RPC para "último peso por serie"; con ~350 filas por usuario y año y el filtro por ejercicios del día, la reducción en cliente es simple, tipada y rápida. Evita N consultas por serie.

**Alternatives considered**:
- Una consulta por serie con `limit(1)`: decenas de peticiones por día; descartado.
- Vista materializada/RPC: requeriría migración y el esquema ya está creado; se deja como evolución si el volumen crece.
- Traer todo el historial sin filtrar por ejercicio: crece sin necesidad.

## 5. Escritura de pesos: upsert y borrado

**Decision**: `saveWeightLog` calcula `logged_date` con `getTodayIsoDate()` en el momento de la llamada, valida en API (`weightKg` número ≥ 0 con ≤ 2 decimales, `setNumber` entero ≥ 1) y ejecuta `upsert` con `onConflict: 'exercise_id,set_number,logged_date'`, incluyendo `user_id` de la sesión y `select().single()` para devolver el registro. `deleteWeightLog` calcula también la fecha al ejecutarse y elimina por `exercise_id`, `set_number`, `logged_date` y `user_id`.

**Rationale**: la restricción única del esquema es exactamente la clave de negocio (FR-021); el upsert evita duplicados y carreras entre pestañas. Calcular la fecha dentro de la mutación cumple el caso límite de la sesión abierta antes de medianoche. La validación doble (UI + API) protege ante llamadas inconsistentes.

**Alternatives considered**:
- `insert` + manejo de error de duplicado + `update`: más pasos y carreras.
- Actualizar por `id` previamente consultado: requiere leer y puede apuntar a otro registro.

## 6. Query keys e invalidación

**Decision**:

```text
authKeys.session()                  = ['auth', 'session']
routineKeys.week()                  = ['routine', 'week']
routineKeys.dayWeights(dayId, date) = ['routine', 'weights', dayId, date]
routineKeys.dayWeightsRoot(dayId)   = ['routine', 'weights', dayId]
```

Guardar y eliminar invalidan solo el prefijo `routineKeys.dayWeightsRoot(dayId)` mediante `useMutation.onSuccess`; así se cubre cualquier fecha sin recargar otros días. El logout y el cambio de usuario limpian toda la caché. La rutina semanal no se invalida al guardar pesos.

**Rationale**: keys estructuradas por feature evitan colisiones (principio II) y la invalidación selectiva evita recargar días que no cambiaron. El prefijo por día es robusto ante el cambio de fecha a medianoche, cuando la key consultada y la fecha real de guardado pueden diferir. El estado por fila se mantiene en cada instancia de mutación, sin afectar a otras filas.

**Alternatives considered**:
- Invalidar todo `['routine']`: recarga innecesaria y parpadeos.
- Actualización optimista del mapa: mejora percibida, pero complica el rollback y el feedback de error; se pospone.

## 7. Entrada decimal y validación de peso

**Decision**: usar `<input type="text" inputMode="decimal" enterKeyHint="done">` controlado con un draft local; el parser de `src/common/lib/weight.ts` recorta espacios, acepta `,` o `.` como separador, rechaza vacío, signos, texto y más de dos decimales, y devuelve `number | { error }`. La fila no envía la mutación si el parseo falla; muestra el error y conserva el valor previo. El draft se sincroniza con el valor del servidor solo cuando no está sucio.

**Rationale**: `type="number"` tiene comportamientos inconsistentes con la coma decimal y la rueda del ratón; `text` + `inputMode` da control total y mantiene el teclado numérico. La sincronización condicionada evita perder lo que la persona escribe cuando la consulta se invalida tras guardar.

**Alternatives considered**:
- `type="number"` con `step="0.01"`: acepta/exhibe formatos según navegador y locale; descartado.
- Guardar automáticamente al cambiar: la clarificación exige botón explícito.

## 8. Fecha local y día de la semana

**Decision**: `getTodayIsoDate()` formatea con componentes locales; `getWeekdayNumber(date)` devuelve 1–7 con lunes = 1. La fecha de guardado se calcula en el momento de la mutación, no al montar la vista. `formatShortDate()` usa `Intl.DateTimeFormat('es-ES')`.

**Rationale**: `toISOString()` convierte a UTC y puede devolver el día anterior/siguiente cerca de medianoche, violando el edge case y la expectativa del gimnasio. Calcular la fecha al guardar cubre el caso de la sesión abierta antes de medianoche.

**Alternatives considered**:
- `toISOString().slice(0, 10)`: incorrecto en zonas UTC−/UTC+.
- Guardar un timestamp: el esquema usa `date`; se mantiene.

## 9. Guardas de ruta y estados de carga

**Decision**: `RequireAuth` y `GuestOnly` consumen `useAuthSession`. Mientras `isPending`, renderizan `Spinner` a pantalla completa sin contenido privado. Con sesión nula, `RequireAuth` devuelve `<Navigate to="/login" replace />`; con sesión, `GuestOnly` devuelve `<Navigate to="/routine" replace />`. Rutas: `/login` (GuestOnly), `/routine` (RequireAuth), `/` y `*` redirigen a `/routine`.

**Rationale**: las guardas como componentes funcionan con `createBrowserRouter` sin duplicar loaders ni lógica de sesión, y el estado de carga cumple FR-008. La composición queda en `app`, que puede importar ambas features.

**Alternatives considered**:
- Loaders del router: requerirían acceso al `QueryClient` y duplicarían la lógica de sesión.
- Guardas dentro de cada feature: `routine` no puede importar `auth`; violaría fronteras.

## 10. Testing con API mockeada

**Decision**: los tests de UI/hooks/guardas/páginas mockean los módulos `@/features/auth/api/authApi` y `@/features/routine/api/routineApi`. Se renderiza con un `QueryClient` nuevo por test (`retry: false`, `gcTime: 0`) desde `src/common/test/render.tsx`. Los tests de API mockean `@/common/supabase/client` con un builder encadenable y verifican filtros, orden, `onConflict` y mapeo. Todas las interacciones usan `user-event`; los relojes se controlan con `vi.setSystemTime` y `advanceTimers` en `userEvent.setup`.

**Rationale**: mockear la capa `api/` desacopla los tests de la red y de Supabase, hace deterministas los flujos y verifica el contrato que consumen los hooks. Un QueryClient por test evita fugas de caché entre casos (especialmente tras el logout). `common/test` respeta las fronteras: las features pueden importar `common`, no `app`.

**Alternatives considered**:
- Mock Service Worker (MSW): más realismo, pero añade dependencia no prevista y no era lo solicitado.
- Tests contra un Supabase local: lentos y dependientes de Docker; no bloquean la entrega.

## 11. Tailwind CSS v4 y tokens del tema

**Decision**: crear `src/index.css` con `@import "tailwindcss";` y un bloque `@theme` que defina los tokens usados por el scaffold (`--color-surface`, `--color-surface-muted`, `--color-border`, `--color-brand-500`, `--color-brand-600`, `--color-content`, `--color-content-muted`, `--radius-card`). Importarlo en `main.tsx`. Mantener `@tailwindcss/vite` como plugin.

**Rationale**: hoy no existe hoja de estilos ni importación, por lo que las clases del scaffold no producen estilos. Sin esta base, la UI mobile-first y los objetivos táctiles no se pueden validar.

**Alternatives considered**:
- Crear un `tailwind.config.js` clásico: Tailwind v4 usa configuración CSS-first; el plugin ya está instalado.
- Dejar los estilos para después: bloquea SC-006 y la validación visual.

## 12. Verificación de tipos con `tsconfig` de solución

**Decision**: la verificación efectiva es `pnpm exec tsc -b` (proyecto `tsconfig.app.json` + `tsconfig.node.json`, sin emitir). Se ejecuta además `pnpm exec tsc --noEmit` para cumplir la puerta literal, dejando constancia de que el comando raíz sin `-b` no inspecciona archivos porque `tsconfig.json` tiene `files: []`. `pnpm build` vuelve a ejecutar `tsc -b`.

**Rationale**: la constitución exige que la puerta cubra todo `src/`; confiar solo en `tsc --noEmit` daría una falsa sensación de seguridad. Mantener ambos comandos satisface la letra y el espíritu de la regla.

**Alternatives considered**:
- Cambiar `tsconfig.json` a un proyecto único: afectaría la configuración de Vite/Node y queda fuera del alcance.
- Confiar solo en `pnpm build`: no aísla errores de tipos del bundler.

## 13. Riesgos y verificaciones pendientes

- **Tipos exactos del esquema**: confirmar nulabilidad, defaults y FKs antes de escribir `database.types.ts`; si `weight_kg` tiene escala distinta, ajustar la validación de la UI.
- **Unicidad de `routine_days`**: el plan asume una fila por `user_id` + `day_of_week`. Si no existe la restricción, la UI debe tolerar duplicados mostrando el primero por orden; se recomienda verificarlo en Supabase.
- **Políticas RLS**: asumidas según la constitución; los tests manuales con dos cuentas de `quickstart.md` son la verificación.
- **CLI de Supabase**: no disponible en el entorno; la generación de tipos queda como mejora posterior.
- **Aviso de lint**: `boundaries/no-private` está deprecado; no bloquea, pero puede migrarse a selectores de `boundaries/dependencies` en una tarea de mantenimiento.
