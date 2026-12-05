# 009 · Panel principal y cobros del inmueble

Estado: aprobada · Paquetes: `packages/domain` (pendientes y totales), `apps/api`, `apps/web`

## Objetivo

Saber de un vistazo qué hay pendiente de cobro, en qué casa y de quién, y marcar pagos en un toque.

## Reglas

**Panel principal**

- **R1** — Arriba, un resumen con el **total pendiente de cobro** (alquiler y gastos de todos los inmuebles) y lo **cobrado este mes**. La cifra grande es lo pendiente («Te deben»); debajo, en pequeño, cuánto de ello es atrasado (R3) y lo cobrado en el mes en curso.
- **R2** — Debajo, los **pendientes agrupados por inmueble y por inquilino**: cada inquilino con sus conceptos pendientes ("Alquiler octubre 500 €", "Luz septiembre 30 €") y su total. Cada concepto es una fila corta: qué es, el mes abreviado (con el año si no es el del mes en curso) y el importe. Cada inmueble es una tarjeta con su total y la barra de reparto (docs/estilo.md) de lo pendiente por inquilino; cada inquilino lleva delante el cuadrado del color de su tramo. Los inmuebles sin pendientes no aparecen en este bloque. No se muestra la ocupación. Los gastos de una liquidación aparecen como una sola línea desplegable (spec 011, R12).
- **R3** — Los pendientes de meses anteriores al actual aparecen primero y con la etiqueta «atrasado» (no solo el color).
- **R4** — Avisos, si los hay: facturas propuestas por la IA pendientes de revisar, cobros desactualizados, plazos de conservación vencidos (spec 007, R14) e inmuebles bloqueados por el plan (spec 010, R10e). Los inmuebles bloqueados no cuentan en los totales.
- **R5** — Una tarjeta por inmueble con su nombre y su pendiente. Al tocarla se abre el inmueble; al tocar un inquilino del bloque de pendientes se abre la pantalla de cobros de su inmueble.
- **R5b** — Los inmuebles archivados no aparecen en el panel ni cuentan en nada (spec 007, R11c). El aviso de cobros desactualizados dice cuántos hay en cada inmueble y lleva a sus cobros. Hasta la fase 5 solo hay alquileres: el aviso de facturas por revisar llega con la tarea 5.3 y el de plazos de conservación con la 6.6b.

**Cobros del inmueble** (pestaña Cobros de cada inmueble, spec 007, R15)

- **R6** — Selector de mes; por defecto, el mes en curso. Justo debajo, los totales del mes (R11).
- **R7** — Arriba, destacados, los pendientes de meses anteriores al mes en curso de ese inmueble (los del mes elegido no se repiten aquí). Plegados en una línea que dice cuántos son y su total; al desplegarla se ve cada uno con su mes.
- **R8** — Para el mes elegido, una fila **plegable** por inquilino que, cerrada, muestra su total del mes y lo que le falta por pagar (o «Pagado»), con «Todo pagado» y «En otra fecha» a mano (R10). Desplegada: su cobro de alquiler y sus partes de gastos, cada uno pagado (con fecha) o pendiente. Empiezan plegadas. Una parte de gasto pertenece al mes en que se reparte la factura (no al de su periodo); si está en una liquidación, al mes en que se crea la liquidación (spec 011, R11).
- **R9** — **Un toque** marca un concepto como pagado con la fecha de hoy. La fecha se puede cambiar después ("Cambiar fecha de pago") allí donde se marca: cobros de alquiler, partes de gastos, partes de una liquidación y ventanas del timeline. El marcado se puede deshacer. La fecha nunca es posterior a hoy (spec 005, R7).
- **R10** — Botón **"Todo pagado"** por inquilino y mes: marca como pagados, con la fecha de hoy, su alquiler y todas sus partes de gastos pendientes de ese mes. Al lado, **"En otra fecha"** hace lo mismo con la fecha que se elija (no posterior a hoy). Se puede deshacer.
- **R11** — Arriba, bajo el selector de mes, los totales del mes del inmueble (cobrado y pendiente) y, aparte, lo que asume la propietaria por habitaciones vacías o días sin ocupar.
- **R12** — Los cobros quitados (spec 005, R11) no aparecen ni cuentan en ningún total. En la pantalla de cobros del inmueble se listan aparte, plegados, para poder restaurarlos.
- **R13** — En la pantalla de cobros del inmueble también se hace lo demás de la spec 005: generar los cobros que falten del mes (R5), añadir uno a mano (R10b), cambiar su importe, moverlo, quitarlo y recalcular los desactualizados (R6b). Hasta la fase 5 solo hay cobros de alquiler; las partes de gastos se añaden con la tarea 5.4.

## Casos de prueba

Hoy es el 2026-10-20. Piso Centro: A con alquiler de octubre de 500 € pendiente y alquiler de septiembre de 500 € pendiente; B con luz de 30 € (repartida el 2026-10-03) pendiente. Ático: todo pagado; en octubre se han cobrado 700 €.

| # | Caso | Resultado esperado |
| --- | --- | --- |
| C1 | Resumen (R1) | Pendiente 1.030 €; cobrado este mes 700 € |
| C2 | Agrupación (R2) | Piso Centro → A 1.000 €, B 30 €; Ático no aparece en pendientes |
| C3 | Meses anteriores (R3, R7) | "Alquiler septiembre 500 €" de A destacado y primero |
| C4 | Un toque (R9) | Luz de B pagada con fecha 2026-10-20; al deshacer, vuelve a pendiente |
| C5 | Todo pagado (R10) | En octubre, A: alquiler de octubre pagado; el de septiembre sigue pendiente |
| C6 | Mes del gasto (R8) | La luz de B (periodo de septiembre, repartida el 3 de octubre) aparece en octubre |
| C7 | Cobro quitado (R12) | Si se quita el cobro de septiembre de A, el pendiente total baja a 530 € |
| C8 | Aviso de revisión (R4) | Con una factura propuesta sin confirmar, aparece el aviso en el panel |
| C9 | Cambiar la fecha (R9) | La luz de B, pagada el 2026-10-20, pasa a pagada el 2026-10-15; con el 2026-10-21, error de validación |
| C10 | Todo pagado en otra fecha (R10) | A, en octubre, con el 2026-10-18: alquiler y partes pagados el 2026-10-18; con el 2026-10-21, error y nada marcado |
| C11 | Fila plegada de un inquilino (R8) | B en octubre: luz de 30 € pendiente; A: alquiler de octubre de 500 € pagado | B: total 30 €, le faltan 30 €; A: total 500 €, «Pagado» |
| C12 | Hoja de cobro (R1–R3) | Atrasado: 500 € (el alquiler de septiembre de A). El mes de los conceptos se abrevia: «sept»; uno de septiembre de 2025, «sept 2025» |

## Fuera de alcance

- Gráficas de ingresos y gastos.
- Recordatorios de impago (spec 005, R9).

## Tareas

- [x] Funciones de dominio: pendientes por inmueble e inquilino, totales del mes
- [x] Panel principal, con alquileres, partes de gastos y aviso de facturas por revisar
- [x] Pantalla de cobros del inmueble con selector de mes
- [x] Marcar pagado, "Todo pagado" y deshacer
- [x] Tests C1–C8 (C6, el mes del gasto, es el C15 de la spec 001)
- [x] Cambiar la fecha de pago en partes, liquidaciones y ventanas del timeline; "Todo pagado" en otra fecha (C9, C10)
- [x] Panel como hoja de cobro: atrasado en el resumen, tarjeta con barra de reparto por inmueble y conceptos en filas cortas (R1–R3), con la tarea 7.3c; test C12
- [x] Cobros como pestaña, totales arriba y filas plegables (R6–R8, R11), con la tarea 7.3c; test C11
