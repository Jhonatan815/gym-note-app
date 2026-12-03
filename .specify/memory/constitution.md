<!--
Sync Impact Report
- Version change: unratified scaffold (placeholders only) → 1.0.0
- Modified principles:
  - PRINCIPLE_1_NAME (scaffold) → I. Arquitectura Feature-Driven Ligera
  - PRINCIPLE_2_NAME (scaffold) → II. Acceso a Datos Desacoplado
  - PRINCIPLE_3_NAME (scaffold) → III. TypeScript Estricto
  - PRINCIPLE_4_NAME (scaffold) → IV. Mobile-First para el Gimnasio
  - PRINCIPLE_5_NAME (scaffold) → V. Testing Colocalizado y Puertas de Calidad
- Added sections:
  - Restricciones Técnicas y de Seguridad
  - Flujo de Desarrollo y Puertas de Calidad
  - Governance (contenido completo: procedimiento de enmienda, versionado y revisión)
- Removed sections: none (el scaffold no contenía contenido de proyecto)
- Deferred TODOs: none
-->

# Gymnote Constitution

## Core Principles

### I. Arquitectura Feature-Driven Ligera

El código fuente vive bajo `src/` en tres capas con fronteras explícitas:

- `src/app/`: composición global, providers, router, guardas de ruta y páginas raíz. Puede importar de `app/`, `features/` y `common/`.
- `src/common/`: cliente singleton de Supabase, `query-client`, componentes UI genéricos y utilidades puras. Puede importar únicamente de `common/`.
- `src/features/<dominio>/`: módulos funcionales autocontenidos, organizados en `api/`, `hooks/`, `components/` y `types/`. Puede importar de `common/` y de su propio dominio, nunca de otra feature ni de `app/`.

Las fronteras son obligatorias y verificadas por `eslint-plugin-boundaries`: una feature MUST NOT importar de otra feature distinta, y `common/` MUST NOT importar de `features/` ni de `app/`. Una violación de fronteras es un error de lint que bloquea la integración.

**Rationale**: las features independientes limitan el radio de impacto de cada cambio, evitan dependencias cruzadas invisibles y permiten razonar sobre un dominio sin cargar todo el sistema en la cabeza.

### II. Acceso a Datos Desacoplado

El cliente de Supabase MUST instanciarse una sola vez en `src/common/supabase/client.ts`, leyendo `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.

- Toda consulta o mutación a Supabase MUST residir en `src/features/<dominio>/api/`.
- La UI MUST consumir datos exclusivamente mediante hooks de TanStack Query en `src/features/<dominio>/hooks/`; las query keys MUST incluir el nombre del dominio para evitar colisiones entre features.
- Los componentes, páginas y hooks de presentación MUST NOT importar ni invocar `supabase` directamente.
- Al cerrar sesión (`signOut`) se MUST limpiar la caché de TanStack Query con `queryClient.clear()` para impedir filtración de datos entre usuarios.

**Rationale**: concentrar el acceso a datos en `api/` mantiene la UI testeable, intercambiable y libre de detalles de persistencia, y hace que la invalidación de caché y el aislamiento por usuario sean responsabilidad de un único punto.

### III. TypeScript Estricto

El proyecto MUST compilar con TypeScript en modo `strict`, incluyendo `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes`.

- Prohibido usar `any`, `@ts-ignore`, `@ts-expect-error` o cualquier supresión equivalente para silenciar errores de tipos.
- Los datos de origen externo (respuestas de red, `localStorage`, formularios) MUST tratarse como `unknown` y estrecharse con validación explícita antes de usarse.
- Los tipos compartidos dentro de una feature MUST vivir en `src/features/<dominio>/types/`; los tipos genéricos reutilizables pueden vivir en `common/`.

**Rationale**: el tipado estricto convierte errores de integración en errores de compilación y documenta los contratos del dominio sin necesidad de ejecutar la aplicación.

### IV. Mobile-First para el Gimnasio

La interfaz se diseña primero para pantallas móviles y para uso rápido con una mano durante un entrenamiento.

- Los controles interactivos MUST tener áreas táctiles amplias (objetivo mínimo 44×44 px) y separación suficiente para evitar pulsaciones accidentales.
- La acción principal de cada pantalla MUST ser alcanzable con el pulgar y no depender de `hover`.
- Los campos numéricos MUST usar `inputMode="decimal"` (o el modo numérico adecuado) para abrir el teclado correcto.
- Registrar una serie MUST requerir el mínimo de toques posible y mostrar confirmación inmediata del valor guardado.
- El layout MUST ser funcional desde 360 px de ancho y mantener contraste y jerarquía legibles en condiciones de fatiga o luz adversa.

**Rationale**: en el gimnasio el usuario está sudando, con una sola mano libre y sin paciencia para flujos largos; cada toque de más o control pequeño se traduce en registros perdidos.

### V. Testing Colocalizado y Puertas de Calidad

Los tests MUST colocarse junto al código que prueban, con nombres `*.test.ts` o `*.test.tsx`, usando Vitest, React Testing Library y `@testing-library/user-event`.

- Las interacciones MUST simularse con `user-event`; el uso de `fireEvent` está prohibido salvo justificación documentada en el propio test.
- Cada comportamiento nuevo o modificado MUST incluir tests que cubran el camino feliz y los casos límite relevantes del dominio.
- Una tarea MUST NOT declararse finalizada hasta que los cuatro comandos siguientes pasen en verde: `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm test` y `pnpm build`. La verificación de tipos MUST cubrir todo `src/` mediante las referencias de proyecto de `tsconfig.json` cuando la configuración raíz sea de tipo solución; un comando que no inspeccione ningún archivo no cuenta como puerta superada.
- Un test deshabilitado o una aserción comentada MUST considerarse deuda técnica y registrarse como tal; no sustituye a la cobertura exigida.

**Rationale**: los tests junto al código se mantienen sincronizados con el dominio, y las cuatro puertas verifican de forma conjunta fronteras, tipos, comportamiento y empaquetado antes de entregar.

## Restricciones Técnicas y de Seguridad

- Stack obligatorio: React 19, TypeScript estricto, Vite, Tailwind CSS v4, TanStack Query, React Router, Supabase (Auth + PostgreSQL), Vitest + React Testing Library. El gestor de paquetes es `pnpm`; los lockfiles de otros gestores MUST NOT introducirse.
- Las tablas `routine_days`, `routine_exercises` y `weight_logs` MUST tener Row Level Security activo con política `auth.uid() = user_id`.
- El frontend MUST usar únicamente la clave publicable de Supabase; la clave de servicio MUST NOT incluirse en el bundle ni en variables `VITE_*`.
- La configuración de TanStack Query MUST centralizarse en `src/common/` y compartirse mediante un único cliente.
- Los componentes reutilizables solo entran en `common/` cuando son genéricos y sin conocimiento del dominio; de lo contrario permanecen en su feature.

## Flujo de Desarrollo y Puertas de Calidad

- El trabajo sigue el flujo Spec Kit: especificación, plan, tareas, implementación. Cada cambio de comportamiento MUST poder rastrearse hasta una especificación o tarea aprobada.
- Antes de abrir una revisión, la persona autora MUST ejecutar las cuatro puertas de calidad del Principio V y confirmar las fronteras del Principio I.
- La revisión MUST verificar: cumplimiento de fronteras, ausencia de `any` y supresiones, tests colocalizados presentes, comportamiento mobile-first y limpieza de caché al cerrar sesión.
- Cualquier excepción a un principio MUST documentarse en la revisión con motivación, alcance y fecha de revisión; sin esa documentación la excepción se rechaza.

## Governance

Esta constitución prevalece sobre cualquier otra práctica o convención del repositorio; `AGENTS.md` y el resto de guías operativas quedan subordinados a ella y MUST actualizarse cuando la constitución cambie.

**Procedimiento de enmienda**: toda enmienda requiere una propuesta escrita con la motivación, el impacto en el código existente y el plan de migración, aprobada por quien mantiene el proyecto. La propuesta se aplica editando `.specify/memory/constitution.md` y el Sync Impact Report generado MUST eliminarse antes de confirmar el cambio.

**Política de versionado** (semántico):

- MAJOR: eliminación o redefinición incompatible de un principio o regla de gobernanza existente.
- MINOR: nuevo principio o sección, o ampliación material de la guía vigente.
- PATCH: aclaraciones, correcciones de redacción o refinamientos que no cambian el significado.

**Revisión de cumplimiento**: cada revisión de código MUST comprobar el cumplimiento de esta constitución; una violación bloquea la integración. La complejidad añadida MUST justificarse frente a una alternativa más simple, y las excepciones temporales MUST tener fecha de revisión.

**Version**: 1.0.0 | **Ratified**: 2026-12-03 | **Last Amended**: 2026-12-03
