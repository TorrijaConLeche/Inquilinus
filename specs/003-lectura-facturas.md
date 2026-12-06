# 003 · Lectura de facturas con IA

Estado: aprobada · Paquetes: `packages/domain` (validaciones, duplicados), `apps/api` (subida y extracción)

## Objetivo

La usuaria sube uno o varios PDF de facturas de un inmueble de una sola vez. La IA propone, para cada factura, el periodo, el importe y el tipo de gasto; la usuaria revisa y confirma, una a una o todas a la vez. Al confirmar, la factura queda lista para el reparto de la spec 001. La IA nunca confirma nada por su cuenta.

**Entrada:** de 1 a 20 PDF y el inmueble al que pertenecen.
**Salida:** por cada PDF, una factura confirmada con tipo de gasto, periodo (inicio y fin) e importe total en céntimos.

## Reglas

- **R1** — El sistema solo aceptará ficheros PDF de hasta 10 MB cada uno, y hasta **20 PDF por subida**. Un PDF es una sola factura. Un fichero no válido se rechaza sin afectar al resto del lote.
- **R2** — La IA extraerá únicamente: fecha de inicio del periodo, fecha de fin del periodo e importe total. No se extrae compañía ni consumo. Además **sugerirá el tipo de gasto** entre los tipos que existen en el inmueble (por ejemplo, "Luz" si la factura es de electricidad).
- **R2b** — El **periodo** es el del consumo: el que la factura indica con fechas (periodo de facturación o de consumo); si no lo indica pero da las fechas de lectura anterior y actual, va de una a otra. Nunca es una etiqueta como «2025/4» ni la fecha de emisión o de cargo. El **importe** es lo que de verdad se paga: el total con IVA y después de descuentos, abonos y créditos. Si sale 0 €, se queda vacío y es la usuaria quien lo escribe si de verdad es 0 (R9b).
- **R3** — El tipo de gasto sale de la lista de tipos del inmueble (texto libre que define la usuaria: "Luz", "Agua", "Comunidad"…). La sugerencia de la IA es solo una propuesta: la usuaria la confirma o la cambia, y puede crear un tipo nuevo en ese momento. Si ningún tipo encaja, la IA deja el campo vacío.
- **R4** — Si la IA no encuentra un campo, lo dejará vacío y la usuaria deberá rellenarlo antes de confirmar. Nunca se inventa un valor.
- **R5** — La usuaria podrá editar cualquier campo antes de confirmar. Nada se reparte sin su confirmación.
- **R6** — Al confirmar, si ya existe otra factura del mismo tipo de gasto e inmueble cuyo periodo se solapa (al menos un día en común), el sistema avisará y mostrará esa factura. La usuaria decide si continúa o cancela.
- **R7** — Se guardarán tanto los valores propuestos por la IA como los confirmados, para medir el acierto de la IA.
- **R8** — Si la IA falla o tarda más de 60 s, la usuaria podrá rellenar los campos a mano. El PDF se conserva igualmente.
- **R8b** — Mientras la lectura con IA no esté activada (tarea 5.1 del plan), las facturas quedan en estado `subida`, por revisar, para rellenarlas a mano. Lo mismo pasa con las que superan las lecturas del plan (R15).
- **R9** — Validaciones al confirmar: fin igual o posterior a inicio; importe entero en céntimos, **cero o mayor** (nunca negativo).
- **R9b** — Una factura de **0 €** (por ejemplo, por un crédito o un abono que la deja a cero) se puede confirmar: queda `repartida` con su tipo y su periodo, pero **sin partes ni «sin ocupar»**, porque no hay nada que repartir ni que cobrar. La IA sigue dejando vacío el importe cuando lee 0 (R2b): el 0 lo escribe la usuaria a propósito.
- **R10** — A la IA solo se envía el PDF y la lista de nombres de tipos de gasto del inmueble, sin ningún otro dato del inmueble ni de los inquilinos. El PDF se guarda en el bucket privado (ver `docs/rgpd.md`).
- **R10b** — La lectura se hace con Claude en Amazon Bedrock **dentro de la UE**: región europea y modelo con su identificador base o con el perfil de inferencia de la UE, a través del endpoint `bedrock-runtime` (Claude Haiku 5.5 no se sirve por el endpoint `bedrock-mantle` en las regiones de la UE; en ellas se usa con el perfil `eu.anthropic.claude-haiku-5-5`). Mientras AWS no habilite Claude Haiku 5.5 en la cuenta, se usa **de forma provisional Claude Haiku 4.5** con el perfil `eu.anthropic.claude-haiku-4-5-20251001-v1:0`; los identificadores con versión al final (`…-v1:0`) también se admiten. El nivel de esfuerzo bajo se pide solo a los modelos que lo admiten: Haiku 4.5 no lo admite y su petición va sin él. Con una región o un perfil de fuera (por ejemplo, el global), la lectura con IA no se activa y las facturas quedan para rellenar a mano (R8b). La IA devuelve el importe tal como está escrito y la app lo pasa a céntimos; lo que no se entiende sin ambigüedad se queda vacío (R4).
- **R11** — Toda factura confirmada se reparte entre los inquilinos según la spec 001. No hay gastos que solo se registren; la de 0 € (R9b) queda confirmada sin partes.

**Subida múltiple**

- **R12** — Las facturas de un lote se leen de forma independiente, **como mucho 3 a la vez**: si una falla, las demás siguen (R8). Si Bedrock frena por exceso de peticiones, se espera y se reintenta, sin pasar de los 60 s de esa factura (R8). Si el lote lleva más de **2 minutos** leyendo, las facturas que aún no han empezado quedan para rellenar a mano y no gastan del límite del plan (spec 010, R2).
- **R13** — Tras la subida, las facturas aparecen en una lista **por revisar**. Se pueden confirmar una a una o con **"Confirmar todas"**, que confirma las que están completas y deja en la lista las que tienen algún campo vacío. Al terminar, la app propone agrupar las confirmadas en una liquidación (spec 011).
- **R13b** — **Revisión una a una.** Tras subir un lote con alguna factura aceptada, se abre una ventana con las del lote que quedan por revisar, en el orden de la lista. A la izquierda se ve el PDF de la factura; a la derecha, sus datos, para corregirlos y guardarlos (R5), confirmarla con el aviso de solapes (R6) o descartarla (R16). Al confirmar o descartar se pasa a la **siguiente que queda por revisar**: la de después y, tras la última, la primera que quede. Abajo, «‹» y «›» con «2 de 5» se mueven entre las que quedan sin confirmar nada. Las flechas del teclado hacen lo mismo cuando no se está escribiendo en un campo, y Escape cierra. Al cerrar, lo que falte sigue en la lista por revisar, que tiene «Revisar una a una» para volver a abrirla con todas las pendientes. Cuando ya no queda ninguna de la ventana, se cierra: si el inmueble aún tiene otras por revisar, se queda en la lista; si no, se pasa a Liquidaciones, donde se propone agruparlas (R13). En pantallas estrechas no hay vista previa al lado: los datos ocupan la ventana y «Ver factura» abre el PDF entero.
- **R14** — El aviso de solapes (R6) también compara las facturas del mismo lote entre sí.
- **R14b** — Para el aviso de solapes cuentan las facturas ya confirmadas del inmueble y las del mismo lote que tengan tipo y periodo. Con **"Confirmar todas"**, las que se solapan con otra se quedan por revisar con su aviso (como las incompletas), y la usuaria las confirma una a una si quiere continuar.
- **R15** — Si en un lote hay más facturas que lecturas de IA disponibles en el plan (spec 010, R2), se leen con IA las primeras en orden de subida y las demás quedan para rellenar a mano.
- **R16** — Una factura que aún no está confirmada se puede **descartar**: se borra con su PDF. La subida va directa al bucket privado con permisos firmados, como los documentos (spec 007, R6c).

Estados de la factura: `subida` → `propuesta` (o `error_extraccion`) → `confirmada` → `repartida`.

## Casos de prueba

Con un extractor de IA simulado (interfaz `ExtractorFacturas`), salvo C10.

| # | Caso | Datos | Resultado esperado |
| --- | --- | --- | --- |
| C1 | Extracción completa | La IA devuelve 01/09–30/09 y 87,45 € | Propuesta con inicio 2026-09-01, fin 2026-09-30, importe 8745 |
| C2 | Campo no encontrado (R4) | La IA no devuelve periodo | Periodo vacío; confirmar sin rellenarlo da error |
| C3 | Fichero no PDF (R1) | Se sube un JPG | Rechazado antes de llamar a la IA |
| C4 | Fichero grande (R1) | PDF de 12 MB | Rechazado antes de llamar a la IA |
| C5 | Duplicado exacto (R6) | Ya existe "Luz" 01/09–30/09; se confirma otra "Luz" 01/09–30/09 | Aviso con la factura existente; si la usuaria continúa, se guarda |
| C6 | Solape parcial (R6) | Existe "Luz" 01/08–15/09; nueva "Luz" 10/09–10/10 | Aviso |
| C7 | Periodos contiguos | Existe "Luz" 01/08–31/08; nueva "Luz" 01/09–30/09 | Sin aviso |
| C8 | Mismo periodo, otro tipo | Existe "Luz" 01/09–30/09; nueva "Agua" 01/09–30/09 | Sin aviso |
| C9 | Edición de la usuaria (R5, R7) | La IA propone 87,45 €; la usuaria confirma 78,45 € | Confirmada 7845; propuesta original 8745 guardada |
| C10 | Fallo de la IA (R8) | El extractor lanza un error | Estado `error_extraccion`; la usuaria rellena a mano y confirma |
| C11 | Validación (R9) | Fin 2026-08-31, inicio 2026-09-01 | Error al confirmar |
| C12 | Subida múltiple (R1, R12) | Lote con luz de octubre, luz de noviembre y gas de septiembre a noviembre | Tres facturas en "por revisar", cada una con su propuesta |
| C13 | Tipo sugerido (R2, R3) | Tipos del inmueble: "Luz" y "Gas"; factura de electricidad | Tipo sugerido "Luz"; la usuaria puede cambiarlo |
| C14 | Sin tipo que encaje (R3) | Tipos "Luz" y "Gas"; factura de agua | Tipo vacío; no se puede confirmar sin elegirlo o crearlo |
| C15 | Fichero no válido en un lote (R1) | Lote de 3 PDF y 1 JPG | Se rechaza el JPG; los 3 PDF se procesan |
| C16 | Más de 20 PDF (R1) | Lote de 21 PDF | Se rechaza la subida antes de llamar a la IA |
| C17 | Confirmar todas (R13) | Lote de 3; una sin importe | Se confirman 2; la tercera sigue por revisar |
| C18 | Duplicado dentro del lote (R14) | La luz de octubre dos veces en el mismo lote | Aviso de solape entre ambas |
| C19 | Límite de IA en un lote (R15) | Plan Starter sin lecturas usadas; lote de 7 | Se leen con IA las 5 primeras; las otras 2 quedan para rellenar a mano |
| C20 | Sin IA activada (R8b) | No hay extractor; lote de 2 PDF | Dos facturas en estado `subida`, por revisar, con los campos vacíos |
| C21 | Descartar (R16) | Factura por revisar descartada | Ya no existe ni ella ni su PDF |
| C22 | Lo que llega a la IA (R10) | Se lee un PDF de un inmueble con tipos "Luz" y "Agua" | La petición lleva solo el PDF y `["Luz","Agua"]` |
| C23 | Respuesta inservible (R8) | La IA rechaza, corta la respuesta o devuelve un JSON que no encaja | Falla con un código, sin datos de la factura en el registro; la factura queda para rellenar a mano |
| C24 | Solo en la UE (R10b) | Región `us-east-1` o modelo `global.…` | La lectura con IA no se activa y se avisa con el motivo |
| C24b | Modelo provisional (R10b) | Modelo `eu.anthropic.claude-haiku-4-5-20251001-v1:0` en `eu-north-1` | La lectura con IA se activa y la petición va sin nivel de esfuerzo; con Haiku 5.5 se pide esfuerzo bajo |
| C25 | Bedrock frena (R12) | La IA responde «demasiadas peticiones» a la primera y bien a la segunda | La factura se lee con IA |
| C26 | Lote de 6 (R12) | Seis facturas | Nunca hay más de 3 lecturas a la vez y las 6 se leen |
| C27 | Lote que tarda demasiado (R12) | Las lecturas tardan tanto que pasan los 2 minutos | Las que no han empezado quedan para rellenar a mano y su lectura se devuelve al límite del plan |
| C28 | Siguiente tras confirmar (R13b) | Lote de 5 (A–E). Se confirma A; se pasa con «›» de B a C y se confirma C; después se confirma E | Tras A, B; tras C, D; tras E, la primera que queda, B. Al confirmar B y D no queda ninguna |
| C29 | Flechas entre las que quedan (R13b) | Lote de 5 con B y D confirmadas | Las flechas recorren A, C y E («1 de 3» a «3 de 3»); en A no hay anterior y en E no hay siguiente |
| C30 | Factura de 0 € (R9) | Se confirma una factura con tipo y periodo completos e importe 0 | Se confirma; se rechaza el importe negativo |
| C31 | Confirmar de 0 € sin partes (R9b) | Luz de septiembre de 0 €, con A y B todo el mes | Factura `repartida`, sin partes ni «sin ocupar», sin cobros pendientes para A y B |

**Evaluación de la IA** (aparte de los tests): con 15-20 PDF reales de distintos tipos y compañías, la IA debe acertar periodo e importe en al menos el 90 % de los casos.

## Fuera de alcance

- Fotos o imágenes de facturas (más adelante).
- Varias facturas en un mismo PDF.
- Compañía, consumo y número de factura.
- El reparto entre inquilinos (spec 001).
- Abonos o facturas con importe negativo.
- El alquiler no es un tipo de gasto: lo calcula la spec 002 y se genera cada mes (spec 005).

## Tareas

- [x] Validación de fichero (R1) y de confirmación (R9) en `packages/domain`
- [x] Detección de solapes de periodo (R6) en `packages/domain`
- [x] Interfaz `ExtractorFacturas`, lectura de 3 en 3 con reintentos si Bedrock frena, límite de 60 s por factura y de 2 minutos por lote (R12), y normalización de lo leído
- [x] Implementación con Bedrock (prompt y salida estructurada). Se activa con `APP_BEDROCK_MODELO`; en producción desde la tarea 5.1, con Haiku 4.5 de forma provisional
- [x] Endpoints de subida, lectura y descarte en `apps/api`
- [x] Endpoints de edición, confirmación y «Confirmar todas»
- [x] Subida múltiple y lista por revisar
- [x] Edición, confirmación y "Confirmar todas" en la web, con tipo nuevo al momento
- [x] Solapes dentro del lote (R14, R14b)
- [x] Reparto de lecturas de IA según el plan (R15), con la tarea 8.6
- [x] Modelo provisional Claude Haiku 4.5 mientras AWS no habilite Haiku 5.5 (R10b, C24b)
- [x] Tests C1–C27
- [x] Aceptar facturas de 0 € al confirmarlas, sin partes (R9, R9b); tests C30 y C31
- [x] Revisión una a una en una ventana con la vista previa del PDF (R13b); tests C28 y C29
- [x] Evaluación con PDF reales: 16 facturas (9 de luz, 5 de gas y 2 de agua) con Haiku 4.5, periodo, importe y tipo bien en 16 de 16 en dos pasadas, tras aclarar el periodo y el importe (R2b). Se repite con `pnpm --filter @inquilinus/api evaluar:lectura <carpeta>` (`apps/api/evaluacion/`)
