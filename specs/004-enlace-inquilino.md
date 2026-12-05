# 004 · Enlace y vista del inquilino

Estado: aprobada · Paquetes: `packages/domain` (caducidad, pendiente, detalle del cálculo), `apps/api`, `apps/web`

## Objetivo

La propietaria comparte con cada inquilino un enlace sin cuenta donde ve todo lo de su estancia: lo que le falta por pagar, sus cobros de alquiler, los gastos repartidos con el detalle del cálculo, su fianza y, si la propietaria lo permite, las facturas en PDF. Es de solo lectura.

## Reglas

- **R1** — Cada inquilino tendrá su propio enlace, que identifica quién ve la vista. El token será aleatorio de al menos 128 bits y solo se guardará su hash.
- **R2** — La propietaria podrá copiar el enlace, enviarlo por WhatsApp, revocarlo y regenerarlo. Regenerar invalida el anterior.
- **R2c** — Como solo se guarda el hash (R1), el enlace se copia o se envía al generarlo o al regenerarlo. Después, la ficha del inquilino muestra que tiene enlace, desde cuándo, hasta cuándo funciona y si permite la descarga; para volver a mandarlo, se regenera.
- **R2d** — «Enviar por WhatsApp» abre WhatsApp con un mensaje que lleva el enlace, sin número: la propietaria elige el contacto (no se guardan datos de contacto, R9).
- **R2e** — Un inquilino borrado (anonimizado, spec 007, R12) no puede tener enlace. Generar, revocar, regenerar y cambiar la descarga quedan en el histórico (spec 012, grupo Enlaces).
- **R2f** — **Ver como lo ve el inquilino.** Como el enlace no se puede volver a copiar (R2c), la casilla «Enlace» de la ficha lleva «Ver como lo ve {nombre}», que abre su vista (R5–R12) dentro de la sesión de la propietaria, sin enlace: funciona tenga o no enlace, y aunque esté revocado o caducado. Arriba lleva una franja «Así ve {nombre} su enlace» con la vuelta a la ficha. La descarga de facturas se ve como la tenga su enlace (habilitada si no tiene) y el PDF va por la ruta de la propietaria. Solo la propietaria del inmueble (404 si no), nunca de un inquilino borrado (R2e) ni de un inmueble bloqueado por el plan (spec 010, R10b: vuelve a la lista con el aviso). No queda en el histórico: solo es mirar. En la web, `/vista-previa/<inmueble>/<inquilino>`, con `noindex`; en la API, `GET /inmuebles/<id>/inquilinos/<id>/vista`.
- **R2b** — La propietaria podrá habilitar o deshabilitar la descarga de facturas en cada enlace. Por defecto está habilitada.
- **R3** — El enlace funciona durante la estancia y hasta 3 meses después de la fecha de salida (inclusive). Si cambia la fecha de salida, la caducidad se recalcula.
- **R3b** — La caducidad se calcula al consultar con la última salida del inquilino; si tiene una estancia sin salida, no caduca.
- **R4** — Con un token revocado, caducado o inexistente, la página mostrará el mismo mensaje ("Este enlace ya no está disponible"), sin revelar cuál es el motivo ni ningún dato.
- **R5** — Arriba se mostrará el **total pendiente**: suma de cobros de alquiler y partes de gastos sin pagar. Debajo, **cada cosa que falta**, una por línea: los cobros de alquiler y las partes de gastos sin pagar, y cada liquidación sin pagar del todo como una sola línea con lo que falta (sus gastos no se repiten sueltos). Lo de meses anteriores al actual va primero y con la etiqueta «atrasado», como en el panel (spec 009, R3). Cada línea se despliega con su detalle (R6 y R7). La suma de las líneas es el total.
- **R6** — Debajo, **«Ya pagado»**: lo pagado, lo más reciente primero, con:
  - cobros de alquiler: mes, renta, recargo por vacíos, importe y pagado (con fecha) o pendiente;
  - gastos repartidos: tipo, periodo, total de la factura, su parte, días y pagado (con fecha) o pendiente;
  - liquidaciones: nombre, su total, estado y desglose por factura (spec 011, R15);
  - fianza: importe, fecha de recepción y, si procede, fecha e importe devuelto.
- **R6b** — «Ya pagado» es su histórico de dinero (spec 012, R9): se puede filtrar por tipo de gasto (y «Alquiler») y por fechas. Lo pendiente va siempre arriba (R5), sin filtros.
- **R6d** — Al final, plegada, la **línea de tiempo** del inmueble con su fila resaltada (spec 006). Se abre con «Ver la línea de tiempo».
- **R6c** — En su timeline están las estancias de todos (para entender el reparto), pero chinchetas y barras llevan solo lo suyo: la chincheta, su cobro; la barra, el total de la factura y si él ha pagado su parte (spec 006, R10). Al pulsarlas se abre la ventana con solo lo suyo (spec 006, R11 y R12).
- **R7** — Cada gasto mostrará el detalle del cálculo por tramos de días, con el nombre de pila de los presentes. Por ejemplo: "Del 1 al 20: tú y Alex → 30,00 €. Del 21 al 30: tú, Alex y Jorge → 10,00 €". Encima, una barra con esos tramos, cada uno del ancho de sus días (docs/estilo.md, «Barra de reparto»).
- **R7b** — El inquilino nunca verá lo que han pagado o deben los demás; solo el estado de sus propios pagos.
- **R8** — Si la descarga está habilitada (R2b), el PDF de cada factura se podrá descargar con una URL firmada que caduca a los 5 minutos. Si no, no aparece el botón y la API responde 404.
- **R9** — La vista solo muestra datos de esa estancia. Nunca muestra documentos, DNI ni datos de contacto, ni los suyos ni los de otros.
- **R10** — Se muestran los cobros y repartos guardados (foto fija). Si la propietaria recalcula, la vista se actualiza.
- **R11b** — Si el inmueble está bloqueado por el plan (spec 010, R10d), la vista sigue funcionando con lo que había y muestra el aviso "Este inmueble no está actualizado".
- **R11** — Las páginas llevarán `noindex`, `Cache-Control: private, no-store` y `Referrer-Policy: no-referrer`.
- **R12** — La vista está en `/i/<token>` y usa el idioma del navegador, con un selector es/en que se recuerda en ese navegador (docs/estilo.md). La descarga del PDF va por `/api/publico/<token>/facturas/<id>/pdf`.

## Casos de prueba

| # | Caso | Datos | Resultado esperado |
| --- | --- | --- | --- |
| C1 | Enlace válido | Token de A, estancia activa | Vista con los datos de A |
| C2 | Revocado (R4) | Token de A revocado | "Este enlace ya no está disponible" |
| C3 | Caducidad (R3) | A sale el 2026-09-30 | Válido el 2026-12-30; caducado el 2026-12-31 |
| C4 | Regenerar (R2) | Se regenera el enlace de A | El token antiguo da el mensaje de C2; el nuevo funciona |
| C5 | Total pendiente (R5) | Alquiler sept 500 € pendiente; luz 40 € pendiente; agua 10 € pagada | Pendiente 540 € |
| C6 | Detalle del cálculo (R7, R7b) | Caso C1 de la spec 001, vista de A | Tramos 1–20 (tú y B, 30 €) y 21–30 (tú, B y C, 10 €); total 40 €. No aparece si B o C han pagado |
| C7 | Descarga (R8) | A descarga la factura de luz | URL firmada válida 5 minutos |
| C7b | Descarga deshabilitada (R2b) | La propietaria deshabilita la descarga en el enlace de A | Sin botón de descarga; la API responde 404 |
| C8 | Aislamiento (R9) | Con el token de A se pide una factura de otro inmueble | 404 |
| C9 | Token mal formado (R4) | `/i/abc` | Mismo mensaje que C2 |
| C10 | Cabeceras (R11) | Cualquier respuesta de la vista | Llevan las tres cabeceras |
| C11 | Lo pendiente (R5, R6) | Datos de C5, hoy 2026-10-20, con el alquiler de septiembre y la luz repartida en octubre | Líneas: alquiler de septiembre 500 €, atrasado y primero, y luz 40 €; suman 540 €, el total. El agua, pagada, va en «Ya pagado» |
| C12 | Liquidación a medias (R5) | Liquidación de luz 40 € (pagada) y agua 20 € (sin pagar) | Una sola línea de la liquidación con 20 €; ni la luz ni el agua salen sueltas, ni en lo pendiente ni en «Ya pagado» |
| C13 | Ver como lo ve el inquilino (R2f) | La propietaria pide la vista de A, sin enlace generado | La misma vista que da el token de A (C1), con la descarga habilitada |
| C14 | Aislamiento de la vista previa (R2f) | Otra usuaria pide la vista de A; o se pide la de un inquilino borrado | 404 |

## Fuera de alcance

- Que el inquilino marque pagos o suba justificantes.
- Ver sus documentos (contrato, justificante de la fianza).
- Notificaciones o avisos de nuevos cargos.

## Tareas

- [x] Caducidad (R3), total pendiente (R5) y tramos del detalle (R7) en `packages/domain`
- [x] Guardar el detalle por tramos junto al reparto (foto fija)
- [x] Generar, revocar y regenerar enlaces en `apps/api` y en la ficha del inquilino (tarea 6.4)
- [x] Vista pública en `apps/web`
- [x] Tests C1–C10 y C7b (C3, con la caducidad de `enlacePorToken`)
- [x] Vista como recibo de lo pendiente: cada cosa que falta arriba, «Ya pagado» con filtros y la línea de tiempo plegada al final (R5, R6, R6b, R6d), con la tarea 7.3c; tests C11 y C12
- [x] Ver como lo ve el inquilino desde su ficha, sin enlace (R2f); tests C13 y C14
