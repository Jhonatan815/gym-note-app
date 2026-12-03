# AGENTS.md — Gymnote

## Proyecto y Stack

- **Aplicación:** Gymnote (seguimiento de rutinas de gimnasio y registro de pesos, enfoque mobile-first).
- **Stack:** React 19, TypeScript estricto, Vite, Tailwind CSS v4, TanStack Query, React Router, Supabase (Auth + PostgreSQL), Vitest + React Testing Library + `@testing-library/user-event`.
- **Gestor de paquetes:** `pnpm` únicamente.

## Arquitectura y Fronteras (`eslint-plugin-boundaries`)

Todo el código fuente vive bajo `src/` dividido en 3 capas estrictas:

1. `src/app/`: Configuración global, providers (`QueryClientProvider`), router, guardas de ruta y páginas raíz. Puede importar de `app/`, `features/` y `common/`.
2. `src/features/<dominio>/`: Módulos funcionales independientes (`auth/`, `routine/`). Cada feature organiza su código en `api/`, `hooks/`, `components/` y `types/`.
   - **Prohibido** importar entre distintas features (ej. `routine` no importa de `auth`).
   - **Prohibido** importar desde `app/`.
3. `src/common/`: Cliente singleton de Supabase (`src/common/supabase/client.ts`), `query-client.ts`, componentes UI reutilizables y utilidades puras.
   - **Prohibido** importar desde `features/` o `app/`.

## Reglas de Datos y Supabase

- El cliente de Supabase se instancia una sola vez en `src/common/supabase/client.ts` leyendo `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.
- **Prohibido** llamar a `supabase` directamente desde componentes UI o páginas. Toda consulta/mutación va en `src/features/<dominio>/api/` y se expone mediante hooks de TanStack Query en `src/features/<dominio>/hooks/`.
- Las tablas en PostgreSQL son `routine_days`, `routine_exercises` y `weight_logs`, protegidas por Row Level Security (`auth.uid() = user_id`).
- Al cerrar sesión (`signOut`), limpiar la caché de TanStack Query (`queryClient.clear()`).

## Estándares de Código y Testing

- TypeScript estricto: prohibido usar `any` o suprimir errores con `@ts-ignore`.
- Diseño mobile-first: controles táctiles amplios y inputs numéricos cómodos (`inputMode="decimal"`) pensados para usar en el gimnasio con una mano.
- Tests colocalizados (`*.test.ts`, `*.test.tsx`) usando Vitest, React Testing Library y `@testing-library/user-event` (evitar `fireEvent` si es posible).
- Antes de dar cualquier tarea por finalizada, ejecutar y verificar en verde:
  - `pnpm lint`
  - `pnpm exec tsc --noEmit`
  - `pnpm test`
  - `pnpm build`
