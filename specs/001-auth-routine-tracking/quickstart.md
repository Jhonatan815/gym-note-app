# Quickstart — Gymnote v1

**Feature**: `001-auth-routine-tracking` | **Date**: 2026-12-03

Guía para validar de extremo a extremo la v1: acceso, rutina semanal y registro de pesos. No contiene migraciones ni suites de test completas; los detalles de contrato están en [contracts/feature-contracts.md](./contracts/feature-contracts.md) y [data-model.md](./data-model.md).

## Prerrequisitos

- Node.js compatible con Vite 8 y `pnpm` instalado.
- Un proyecto Supabase con:
  - Email/password habilitado en Auth.
  - Las tablas `routine_days`, `routine_exercises` y `weight_logs` con RLS activo y políticas `auth.uid() = user_id` para SELECT/INSERT/UPDATE/DELETE.
  - Restricción única `(user_id, day_of_week)` en `routine_days` y `day_of_week` limitado a 1–7.
  - Restricción única `(exercise_id, set_number, logged_date)` en `weight_logs`.
  - `weight_logs.weight_kg` de tipo numérico y `weight_logs.logged_date` de tipo `date`.
- Dos cuentas de prueba creadas desde el panel de Supabase (la v1 no incluye registro).
- Variables en `.env.local`:

```dotenv
VITE_SUPABASE_URL=https://<proyecto>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<clave-publicable>
```

> Nunca usar la clave de servicio (`service_role`) en el frontend.

## Datos de prueba sugeridos

Cargar en Supabase, para cada cuenta, una rutina semanal fija:

| Día | Título | Descanso | Ejercicios (series) |
|-----|--------|----------|---------------------|
| 1 (lunes) | Pecho y tríceps | No | Press banca (4), Fondos (3), Extensión de tríceps (3) |
| 2 (martes) | Espalda y bíceps | No | Dominadas (4), Remo con barra (4), Curl con mancuernas (3) |
| 3 (miércoles) | Descanso | Sí | — |
| 4 (jueves) | Pierna | No | Sentadilla (5), Peso muerto rumano (4), Gemelos (4) |
| 5 (viernes) | Hombro y core | No | Press militar (4), Elevaciones laterales (3), Plancha (3) |
| 6 (sábado) | Full body | No | Peso muerto (4), Press inclinado (3), Remo con mancuerna (3) |
| 7 (domingo) | Movilidad | Sí | — |

Añadir además un día sin ejercicios y no marcado como descanso (por ejemplo, martes sin filas en `routine_exercises`) para validar el estado vacío. Para la cuenta B, usar títulos distintos y al menos un peso registrado, de modo que sea evidente el aislamiento.

## Ejecutar

```bash
pnpm install
pnpm dev
```

Abrir la URL local en una ventana de 360 px de ancho (DevTools → dispositivo móvil).

## Validación manual

### Acceso y sesión

1. Sin sesión, abrir `/routine`: redirige a `/login` y no muestra datos.
2. Enviar credenciales incorrectas: mensaje genérico, sin indicar si el email existe.
3. Iniciar sesión con la cuenta A: llega a `/routine` y ve la rutina.
4. Recargar y cerrar/abrir la pestaña: la sesión persiste.
5. Con sesión activa, abrir `/login`: redirige a `/routine`.
6. Abrir `/` y una ruta desconocida: redirigen a `/routine` (o a `/login` si no hay sesión).
7. Cerrar sesión: vuelve a `/login`; el botón "atrás" no revela rutina ni pesos.
8. Iniciar sesión con la cuenta B: no aparece ningún dato de la cuenta A.
9. Con un draft sin guardar en una fila de peso, pulsar cerrar sesión: aparece una confirmación explícita; cancelar mantiene la sesión, la caché y el valor introducido; confirmar descarta el draft, cierra sesión y redirige a `/login`.
10. Simular una sesión caducada (eliminar la sesión local desde DevTools o forzar la expiración del token): al cargar o guardar pesos aparece un aviso de sesión caducada y se redirige a `/login`; tras reautenticarse se vuelve a `/routine`.

### Rutina semanal

11. Verificar que se muestran los 7 días de lunes a domingo, sin scroll horizontal.
12. Comprobar que el día actual está seleccionado por defecto (usar un dispositivo con la fecha real).
13. Seleccionar otro día: cambian título y ejercicios; la selección se resalta.
14. Abrir el día de descanso: indicador claro, sin ejercicios ni campos de peso.
15. Abrir el día sin ejercicios (no descanso): mensaje "sin ejercicios", distinto del descanso.
16. Verificar el orden de ejercicios y que cada uno muestra sus series objetivo.
17. Si se elimina temporalmente una fila de `routine_days`, el día sigue visible como "sin rutina configurada".
18. En Supabase, verificar el esquema: unicidad `(user_id, day_of_week)` en `routine_days`, `day_of_week` entre 1 y 7, claves foráneas y `user_id` coherentes en `routine_exercises`, tipos de `weight_logs` y RLS activo en las tres tablas. El aislamiento se comprueba intentando leer filas de la otra cuenta desde el cliente: no deben aparecer.

### Registro de pesos

19. En un ejercicio, verificar una fila numerada por cada serie objetivo.
20. Enfocar un campo en móvil: se abre teclado numérico con decimales.
21. En una serie sin historial: campo vacío y sin referencia previa.
22. En una serie con historial: se muestra el último peso previo y su fecha.
23. Introducir `42,5` y pulsar guardar: feedback "Guardado" y valor persistido tras recargar.
24. Introducir `42.5` en otra serie: se acepta el punto como separador.
25. Editar el peso ya guardado hoy y guardar: se reemplaza, sin duplicar el registro.
26. Consultar un día distinto al actual, guardar un peso: se registra con la fecha de hoy (verificar en Supabase).
27. Dejar el campo vacío y guardar: error de validación; el valor previo no se altera.
28. Introducir texto, negativo, espacios internos (`"4 2,5"`) o tres decimales: se rechaza con mensaje claro; `" 42,5 "` se acepta recortando espacios exteriores y `0` se acepta.
29. Simular fallo de red (DevTools → Offline) y guardar: error visible, el valor introducido se conserva y el reintento funciona al volver online.
30. Eliminar el peso de hoy: desaparece el registro, el campo queda vacío y la referencia vuelve al peso anterior si existe.
31. Abrir la misma cuenta en dos pestañas, editar la misma serie y guardar en ambas: al refrescar, prevalece el último guardado y no hay duplicados.

### Mobile-first

32. A 360 px, completar la consulta de un día y el registro de todas sus series con una sola mano, sin zoom ni scroll horizontal.
33. Verificar áreas táctiles ≥ 44×44 px, foco visible y contraste legible.

## Validación automatizada

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm exec tsc -b
pnpm test
pnpm build
```

> `pnpm exec tsc --noEmit` sobre el `tsconfig.json` raíz (con `files: []`) no inspecciona archivos; `pnpm exec tsc -b` es la verificación efectiva de `src/` y `pnpm build` la repite. Ambas deben quedar en verde, según la constitución.

Resultados esperados:

- `pnpm lint`: sin errores (puede aparecer el aviso de deprecación de `boundaries/no-private`).
- `pnpm test`: todos los tests colocalizados en verde; ningún `fireEvent`; capa `api/` mockeada en tests de UI.
- `pnpm build`: `tsc -b` y `vite build` completan sin errores.

Cobertura mínima esperada de tests:

- `common`: parseo de pesos, fechas locales y registro de drafts sin guardar (`dirty-state`).
- `auth`: API, `useAuthSession`, `useSignIn`, `useSignOut`, `LoginForm`, `SignOutButton`, `AuthSessionSync`, guardas y `LoginPage`.
- `routine`: API, `useRoutineWeek`, `useDayWeights`, `useSaveWeight`, `useDeleteWeight`, `DaySelector`, `ExerciseCard`, `WeightRow`, `RoutineView` y `RoutinePage`.

## Solución de problemas

- **Pantalla en blanco al arrancar**: faltan `VITE_SUPABASE_URL` o `VITE_SUPABASE_PUBLISHABLE_KEY`; el cliente lanza un error explícito.
- **La rutina aparece vacía**: verificar RLS, `user_id` de las filas sembradas y que la sesión corresponda a esa cuenta.
- **El día actual no coincide**: el cálculo usa la zona horaria local del dispositivo; comparar con la fecha del sistema.
- **El guardado no persiste**: confirmar la restricción única y que `logged_date` sea la fecha local en formato `YYYY-MM-DD`.
- **Estilos ausentes**: la app debe importar `src/index.css` con Tailwind v4 y el bloque `@theme`; sin él las clases del scaffold no aplican.
