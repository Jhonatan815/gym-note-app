# Feature Specification: Gymnote v1 — Acceso, Rutina Semanal y Registro de Pesos

**Feature Branch**: `001-auth-routine-tracking`

**Created**: 2026-12-03

**Status**: Clarified — lista para implementación (2026-12-03)

**Input**: User description: "Construir la v1 de gymnote con el siguiente alcance funcional:
1. Autenticación (feature auth): pantalla de inicio de sesión con email y contraseña usando Supabase Auth, persistencia de sesión, protección de rutas privadas (redirigiendo a /login si no hay sesión y a /routine si ya está autenticado) y botón de cerrar sesión que limpia la caché de TanStack Query.
2. Vista de rutina semanal (feature routine): mostrar los 7 días de la semana ordenados (Lunes a Domingo) desde routine_days, permitiendo seleccionar un día (por defecto el día actual de la semana) para ver su título, indicador si es día de descanso y la lista ordenada de ejercicios (routine_exercises) con sus series objetivo.
3. Registro de pesos por serie (feature routine): en cada ejercicio del día seleccionado, mostrar filas numeradas según target_sets con un campo numérico táctil (inputMode="decimal") para introducir o editar el peso en kg, mostrando como referencia el último peso registrado previamente para esa serie y guardando los cambios en weight_logs mediante upsert por ejercicio, número de serie y fecha actual con feedback visual claro de guardado."

## Clarifications

### Session 2026-12-03

- Q: ¿Cómo debe guardarse el peso de una serie después de que la persona lo introduce? → A: Con un botón explícito de guardar en cada fila de serie, que muestra la confirmación visual tras el guardado.
- Q: ¿En qué días debe permitirse introducir o editar pesos? → A: En cualquier día de rutina seleccionado, guardando siempre el registro con la fecha actual.
- Q: ¿Qué debe ocurrir si la persona deja el campo de peso vacío y pulsa guardar? → A: Se rechaza el guardado con validación y se conserva el registro previo; existe una acción explícita para eliminar el registro del día.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Acceso seguro a la rutina personal (Priority: P1)

Como persona que entrena en el gimnasio, quiero iniciar sesión con mi email y contraseña y mantener la sesión abierta, para entrar directamente a mi rutina sin volver a autenticarme en cada visita, sabiendo que nadie más puede ver mis datos.

**Why this priority**: sin autenticación no existe aislamiento de datos ni acceso a la rutina. Es la base sobre la que se apoyan las otras dos historias y la primera barrera de privacidad del producto.

**Independent Test**: se puede probar abriendo la aplicación sin sesión, iniciando sesión con credenciales válidas, recargando la página, cerrando sesión y verificando que las rutas privadas quedan bloqueadas. Entrega valor por sí sola al garantizar que solo la persona autenticada accede a su información.

**Acceptance Scenarios**:

1. **Given** una persona sin sesión activa, **When** intenta abrir la vista de rutina, **Then** el sistema la redirige a la pantalla de inicio de sesión y no muestra ningún dato de rutina.
2. **Given** una persona en la pantalla de inicio de sesión, **When** introduce un email válido y la contraseña correcta y confirma, **Then** accede a la vista de rutina y ve su rutina semanal.
3. **Given** una persona con sesión activa, **When** abre la pantalla de inicio de sesión, **Then** el sistema la redirige directamente a la vista de rutina.
4. **Given** una persona con sesión activa, **When** recarga la aplicación o la vuelve a abrir más tarde, **Then** la sesión se mantiene y accede a la rutina sin volver a introducir credenciales.
5. **Given** una persona autenticada, **When** pulsa cerrar sesión, **Then** vuelve a la pantalla de inicio de sesión y ningún dato de su rutina o pesos permanece visible al navegar atrás o iniciar sesión con otra cuenta.
6. **Given** una persona en la pantalla de inicio de sesión, **When** introduce credenciales incorrectas, **Then** ve un mensaje de error comprensible y permanece en la pantalla de inicio de sesión.

---

### User Story 2 - Consultar la rutina semanal del día (Priority: P2)

Como persona que entrena, quiero ver los siete días de la semana y seleccionar uno para consultar su título, si es día de descanso y los ejercicios ordenados con sus series objetivo, para saber qué me toca hacer hoy con una sola mirada.

**Why this priority**: es el contexto necesario para registrar pesos con sentido. Sin la rutina visible, el registro de pesos no tiene referencia de ejercicio ni de series objetivo.

**Independent Test**: con una cuenta con rutina precargada, se puede abrir la vista semanal, comprobar que aparecen los siete días en orden, que el día actual está seleccionado por defecto, cambiar de día y ver título, indicador de descanso y ejercicios ordenados. Entrega valor como consulta de rutina incluso sin registrar pesos.

**Acceptance Scenarios**:

1. **Given** una persona autenticada con rutina configurada, **When** abre la vista de rutina, **Then** ve los siete días de la semana ordenados de lunes a domingo.
2. **Given** la vista de rutina recién abierta, **When** la persona no ha seleccionado otro día, **Then** el día actual de la semana aparece seleccionado por defecto.
3. **Given** un día seleccionado, **When** el día tiene ejercicios, **Then** se muestra su título, se indica que no es día de descanso y se listan sus ejercicios en el orden definido, cada uno con su número de series objetivo.
4. **Given** un día seleccionado marcado como descanso, **When** la persona lo consulta, **Then** se muestra su título y un indicador claro de descanso, sin lista de ejercicios ni controles de registro de peso.
5. **Given** una persona que cambia de día, **When** selecciona otro día de la semana, **Then** el contenido mostrado corresponde a ese día y la selección se refleja visualmente.
6. **Given** un día sin ejercicios configurados y que no está marcado como descanso, **When** la persona lo consulta, **Then** se muestra un mensaje que indica que no hay ejercicios para ese día, sin errores ni pantallas vacías ambiguas.

---

### User Story 3 - Registrar el peso de cada serie (Priority: P3)

Como persona que entrena, quiero introducir o editar el peso en kilogramos de cada serie de un ejercicio, viendo como referencia el último peso que registré para esa misma serie, para llevar un seguimiento rápido y fiable sin usar notas ni cálculos mentales.

**Why this priority**: es la propuesta de valor central de Gymnote: convertir la sesión de gimnasio en un historial de pesos utilizable. Se apoya en las historias 1 y 2 y completa el ciclo de uso diario.

**Independent Test**: con la rutina de un día visible, se puede introducir un peso en una serie, ver la confirmación de guardado, recargar la página y comprobar que el valor persiste y que aparece como referencia en la siguiente sesión. Entrega valor por sí sola al permitir registrar y recuperar pesos.

**Acceptance Scenarios**:

1. **Given** un ejercicio con series objetivo, **When** la persona lo consulta, **Then** ve una fila numerada por cada serie objetivo, cada una con un campo numérico para el peso en kilogramos.
2. **Given** un campo de peso vacío, **When** la persona lo enfoca en un dispositivo móvil, **Then** se abre un teclado numérico con soporte para decimales.
3. **Given** una serie con un registro anterior, **When** la persona consulta esa serie, **Then** ve como referencia el último peso registrado previamente para esa serie y ejercicio.
4. **Given** una serie sin registros anteriores, **When** la persona la consulta, **Then** el campo aparece vacío y sin referencia de peso previo.
5. **Given** una persona que introduce un peso válido, **When** pulsa la acción de guardar de esa serie, **Then** el valor se guarda asociado al ejercicio, al número de serie y a la fecha actual, y la fila muestra una confirmación visual clara de que quedó guardado.
6. **Given** una serie ya registrada hoy, **When** la persona edita el peso y pulsa guardar, **Then** el nuevo valor reemplaza al anterior del mismo ejercicio, serie y fecha, sin crear un registro duplicado.
7. **Given** una persona que registra pesos en varias series, **When** recarga la aplicación el mismo día, **Then** los valores guardados con la fecha actual se muestran en sus series correspondientes al volver a consultar cada día de rutina.
8. **Given** un peso que no cumple el formato permitido, **When** la persona intenta guardarlo, **Then** el sistema impide el guardado, conserva el valor anterior y muestra un mensaje de validación comprensible.
9. **Given** una persona que consulta un día de rutina distinto al día actual, **When** introduce un peso y pulsa guardar en una de sus series, **Then** el registro se guarda con la fecha actual y queda asociado al ejercicio y número de serie de ese día de rutina.
10. **Given** una persona que deja el campo de peso vacío, **When** pulsa guardar, **Then** el guardado se rechaza con un mensaje de validación y se mantiene el registro previamente guardado.
11. **Given** una serie con un peso guardado hoy, **When** la persona activa la acción explícita de eliminar, **Then** el registro del día se elimina, el campo queda vacío y la referencia muestra el registro anterior más reciente si existe.

---

### Edge Cases

- La sesión caduca mientras la persona está registrando pesos: la siguiente acción debe llevar a iniciar sesión y, tras autenticarse, la persona debe poder volver a la rutina sin que la aplicación quede bloqueada.
- El guardado de un peso falla por falta de conexión o error del servidor: la interfaz debe indicar que no se guardó y permitir reintentar sin perder el valor introducido.
- La persona abre la aplicación justo antes de la medianoche y guarda después: el peso debe quedar asociado a la fecha real del guardado.
- El peso introducido contiene coma decimal, espacios, signo negativo, cero o más de dos decimales: debe validarse con un criterio único; cero y los decimales válidos se aceptan, mientras que negativos, espacios, más de dos decimales o texto se rechazan con mensajes claros.
- El peso introducido es inusualmente alto: debe aceptarse si es un número válido, sin bloquear de forma arbitraria.
- Un ejercicio tiene cero series objetivo o un número de series no válido: no debe generar filas vacías ni errores; se muestra el ejercicio sin controles de registro.
- La rutina de la persona no está configurada o está incompleta para algunos días: la vista debe seguir siendo navegable y explicar la ausencia de datos.
- La persona tiene la aplicación abierta en dos pestañas y edita la misma serie: al guardar, el último valor confirmado prevalece y ambas vistas deben reflejar el estado guardado al refrescar.
- La persona registra pesos de varios días de rutina en una misma fecha: cada registro debe quedar asociado a su ejercicio, serie y fecha actual, sin mezclarse ni sobrescribirse entre días de rutina distintos.
- La persona deja el campo de peso vacío y pulsa guardar: no se elimina ni se altera el registro existente; se muestra un mensaje de validación y se conserva el valor anterior.
- La persona elimina por error el peso del día: la acción de eliminar debe ser explícita y afectar únicamente al registro de esa serie en la fecha actual.
- La persona cierra sesión con cambios de peso pendientes de guardar: debe advertirse antes de descartar o completar el guardado, sin dejar datos de otra cuenta en pantalla.

## Requirements *(mandatory)*

### Functional Requirements

**Acceso y sesión**

- **FR-001**: El sistema MUST permitir iniciar sesión con email y contraseña.
- **FR-002**: El sistema MUST validar que el email tenga formato válido y que la contraseña no esté vacía antes de enviar la solicitud.
- **FR-003**: El sistema MUST mostrar un mensaje de error comprensible cuando las credenciales son incorrectas o el servicio de autenticación no responde, sin revelar si el email existe.
- **FR-004**: El sistema MUST mantener la sesión entre recargas y visitas posteriores mientras la sesión siga siendo válida.
- **FR-005**: El sistema MUST impedir el acceso a cualquier vista privada cuando no existe una sesión válida, redirigiendo a la pantalla de inicio de sesión.
- **FR-006**: El sistema MUST redirigir a la vista de rutina cuando una persona ya autenticada intenta abrir la pantalla de inicio de sesión.
- **FR-007**: El sistema MUST ofrecer una acción de cerrar sesión que finalice la sesión y elimine de la interfaz todos los datos en caché de la cuenta anterior.
- **FR-008**: El sistema MUST mostrar un estado de carga mientras se determina si existe una sesión activa, evitando mostrar contenido privado antes de confirmar la autenticación.

**Rutina semanal**

- **FR-009**: El sistema MUST mostrar los siete días de la semana ordenados de lunes a domingo para la persona autenticada.
- **FR-010**: El sistema MUST seleccionar por defecto el día de la semana correspondiente a la fecha actual y resaltar visualmente la selección.
- **FR-011**: El sistema MUST permitir cambiar el día seleccionado y actualizar el contenido mostrado en consecuencia.
- **FR-012**: El sistema MUST mostrar el título del día seleccionado y un indicador claro cuando el día esté marcado como descanso.
- **FR-013**: El sistema MUST listar los ejercicios del día seleccionado en su orden definido, mostrando el nombre de cada ejercicio y sus series objetivo.
- **FR-014**: El sistema MUST mostrar un mensaje explícito cuando el día seleccionado no tenga ejercicios, distinguiéndolo de un día de descanso.
- **FR-015**: El sistema MUST mostrar únicamente la rutina y los registros de la persona autenticada.

**Registro de pesos**

- **FR-016**: El sistema MUST mostrar una fila numerada por cada serie objetivo de cada ejercicio del día seleccionado.
- **FR-017**: El sistema MUST ofrecer en cada fila un campo numérico táctil y una acción de guardado propia de la fila, que permita introducir el peso en kilogramos con decimales y confirmar su guardado.
- **FR-018**: El sistema MUST mostrar, como referencia en cada serie, el último peso registrado previamente para ese ejercicio y número de serie, indicando la fecha de ese registro cuando exista.
- **FR-019**: El sistema MUST precargar el valor ya guardado para el ejercicio, la serie y la fecha actual, si existe, para permitir su edición.
- **FR-020**: El sistema MUST guardar el peso asociado al ejercicio, número de serie, fecha actual y persona autenticada, únicamente cuando la persona active la acción de guardado de esa fila.
- **FR-021**: El sistema MUST reemplazar el registro existente cuando se guarda un nuevo peso para el mismo ejercicio, número de serie y fecha, sin crear duplicados.
- **FR-022**: El sistema MUST mostrar una confirmación visual clara e inmediata en la fila cuando un peso se guarda correctamente, y un estado de error comprensible en esa misma fila cuando no se puede guardar.
- **FR-023**: El sistema MUST validar que el peso sea un número mayor o igual a cero con un máximo de dos decimales, aceptando coma o punto como separador decimal, y MUST rechazar el guardado de valores inválidos o de un campo vacío, conservando el registro previamente guardado.
- **FR-024**: El sistema MUST conservar el valor introducido por la persona cuando el guardado falla, ofreciendo la posibilidad de reintentar.
- **FR-025**: El sistema MUST refrescar el estado de la fila tras un guardado correcto (valor guardado del día, confirmación y disponibilidad de edición/eliminación) y MUST mantener la referencia de "último peso" como el registro más reciente anterior a la fecha actual; el valor guardado hoy no reemplaza esa referencia histórica.
- **FR-026**: El sistema MUST permitir introducir y guardar pesos en los ejercicios de cualquier día de rutina seleccionado, asociando cada registro a la fecha actual y no a la fecha del día de rutina mostrado.
- **FR-027**: El sistema MUST ofrecer una acción explícita para eliminar el registro de peso de la fecha actual de una serie; al completarse, MUST eliminar únicamente ese registro, dejar el campo vacío y recalcular la referencia con el registro anterior más reciente, mostrando confirmación visual.

### Key Entities *(include if feature involves data)*

- **Cuenta**: persona autenticada identificada por su email. Agrupa su rutina y todos sus registros de peso; sus datos nunca son visibles para otra cuenta.
- **Día de rutina**: uno de los siete días de la semana, con un orden fijo de lunes a domingo, un título descriptivo y una marca que indica si es día de descanso.
- **Ejercicio de rutina**: movimiento asignado a un día de rutina, con un nombre, un orden dentro del día y un número de series objetivo.
- **Registro de peso**: peso en kilogramos introducido para un ejercicio, un número de serie y una fecha concretos, perteneciente a una cuenta. Existe como máximo un registro por cuenta, ejercicio, serie y fecha.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Una persona puede iniciar sesión y ver la rutina del día actual en menos de 30 segundos desde que abre la aplicación, en un dispositivo móvil y con conexión habitual.
- **SC-002**: El 95% de las personas autenticadas llega a la vista de rutina en un solo paso tras iniciar sesión, sin pantallas intermedias ni errores.
- **SC-003**: Registrar o editar el peso de una serie requiere como máximo tres interacciones (enfocar el campo, introducir el valor y pulsar guardar) y la confirmación visual aparece en menos de 1 segundo tras un guardado correcto.
- **SC-004**: El 100% de los pesos guardados correctamente siguen visibles y asociados a su serie después de recargar la aplicación el mismo día.
- **SC-005**: Ninguna cuenta puede ver rutina, ejercicios o pesos de otra cuenta en ningún flujo de la v1, verificado con al menos dos cuentas de prueba.
- **SC-006**: Una persona puede completar la consulta de un día y el registro de todas sus series sin desplazamiento horizontal ni zoom, en una pantalla de 360 px de ancho, usando una sola mano.
- **SC-007**: En una prueba de uso con al menos cinco personas, todas identifican correctamente el último peso registrado de una serie sin realizar toques adicionales.
- **SC-008**: El 100% de los intentos de guardado con valores inválidos se rechazan con un mensaje comprensible y sin perder el valor previamente guardado.
- **SC-009**: El 100% de los intentos de guardado con el campo vacío se rechazan sin eliminar ni alterar el peso previamente guardado, y toda eliminación de un peso del día requiere una acción explícita de la persona.

## Assumptions

- La v1 usa únicamente inicio de sesión con email y contraseña; registro de nuevas cuentas, recuperación de contraseña, inicio de sesión social y autenticación multifactor quedan fuera de alcance.
- La rutina de cada cuenta se configura fuera de la aplicación (carga inicial o gestión administrativa); la v1 no incluye un editor de rutinas ni creación de ejercicios desde la interfaz.
- Cada cuenta tiene una única rutina semanal fija de siete días, sin variantes por ciclo, mesociclo o periodización.
- La semana empieza en lunes y el "día actual" se determina con la zona horaria del dispositivo de la persona.
- Existe como máximo un peso por ejercicio, número de serie y fecha; volver a guardar el mismo día actualiza el valor existente, tal como se describe en el alcance.
- Cualquier día de la rutina permite registrar pesos, pero el registro se asocia siempre a la fecha actual; no se crean registros retroactivos ni con la fecha del día de rutina mostrado.
- La eliminación de un peso solo aplica al registro de la fecha actual y requiere una acción explícita; la v1 no permite eliminar registros de fechas pasadas desde la interfaz.
- "Último peso registrado previamente" significa el registro más reciente con fecha anterior a la fecha actual para ese ejercicio y número de serie. Si ya existe un valor para hoy, ese valor se muestra precargado en el campo y la referencia histórica sigue siendo la del registro anterior más reciente.
- Los pesos se expresan en kilogramos, admiten decimales con coma o punto y no requieren conversión a otras unidades en la v1.
- El seguimiento histórico, gráficas de progreso, notas por serie, percepción de esfuerzo (RPE), temporizador de descanso y modo sin conexión quedan fuera de alcance.
- La interfaz está en español y se usa principalmente en un teléfono móvil durante la sesión de entrenamiento.
- Se requiere conexión a internet para iniciar sesión, cargar la rutina y guardar pesos; ante fallos de red se ofrecen mensajes claros y reintento, sin prometer funcionamiento offline.
- Las cuentas de prueba y la rutina de demostración se preparan como parte de la validación, no como funcionalidad visible para la persona usuaria.
