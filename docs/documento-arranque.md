# Inquilinus — Documento de arranque

Nov 5, 2026 · @Moni · Última actualización: Nov 5, 2026

## La idea

Una plataforma web (y más adelante app móvil) donde una propietaria o una gestoría gestiona uno o varios inmuebles en alquiler desde un único sitio: inquilinos, contratos, documentos, cobros de alquiler y suministros.

El diferencial es una función con IA que lee las facturas de suministros y calcula automáticamente el periodo, el total y lo que corresponde a cada inquilino.

**Problema que resuelve:**

- La información de cada inmueble está dispersa entre carpetas, correos, Excel y el banco.
- Repartir suministros entre inquilinos es tedioso, sobre todo cuando entran o salen a mitad de una factura.
- El reparto genera desconfianza: los inquilinos sospechan del cálculo cuando reciben una cifra sin facturas ni desglose.

**Primera usuaria:** yo misma, como propietaria. El proyecto se construye primero para uso propio y después se valida con otros propietarios. El producto se diseña de forma genérica, no a medida de mis inmuebles.

## Funcionalidades

El núcleo es estándar en el mercado; el reparto inteligente de suministros es lo que diferencia la app.

**Núcleo (necesario, pero no diferencial):**

- Varios inmuebles por usuaria, y varias habitaciones por inmueble, cada una con su precio.
- Modalidad de alquiler por inmueble (entero o por habitaciones), elegida al crearlo.
- Tipos de gasto configurables por inmueble (texto libre: luz, agua, comunidad…): de cero a N. Sin gastos = incluidos en el alquiler.
- Ficha de cada inquilino (pertenece al inmueble); ocupaciones de habitación con fecha de entrada y de salida.
- Documentos por inquilino: solo el contrato firmado y el justificante de la fianza. No se guardan DNI ni nóminas.
- Fianza por inquilino: importe, si se ha devuelto (y cuánto) y documento opcional.
- Cobros de alquiler generados automáticamente cada mes (o a mano), con estado pagado o pendiente.
- Seguimiento de qué inquilinos han pagado su parte de cada factura y cuándo, y un timeline por inmueble.

**Diferencial: reparto de suministros con IA**

1. La usuaria sube una o varias facturas en PDF de una sola vez (hasta 20; un PDF por factura; fotos más adelante).
2. La IA extrae el periodo y el importe total de cada una y sugiere su tipo de gasto.
3. La usuaria revisa y confirma, una a una o todas a la vez. Si hay facturas del mismo tipo con el periodo solapado (también dentro del mismo lote), la app avisa.
4. La app prorratea por días según quién vivía allí durante ese periodo, incluidas entradas y salidas a mitad de factura.
5. Se genera un desglose para cada inquilino.
6. Las facturas se agrupan en **liquidaciones** numeradas ("Liquidación 3: tu total 47,30 €"), con el detalle de cada factura a mano (spec 011).
7. Se sigue quién ha pagado su parte y quién no.

**Enlace de solo lectura para el inquilino:** uno por estancia. La propietaria comparte un enlace web (sin cuenta) con un timeline del desglose: facturas, su parte, cuándo se pagó. Ve todo lo de su estancia: lo que le falta por pagar, cobros de alquiler, gastos con el detalle del cálculo y fianza. Ve el nombre de pila de los demás en el detalle, pero no lo que pagan o deben. La propietaria decide en cada enlace si se pueden descargar las facturas. El enlace caduca 3 meses después de la salida. Si el inquilino pide una factura concreta, también se le puede enviar por otros medios (p. ej. WhatsApp).

**Posibles ampliaciones (a validar):**

- Resumen anual por inmueble de ingresos y gastos para la declaración de la renta, exportable para la gestoría. Requiere revisar los detalles fiscales con un asesor.
- Recordatorios de vencimientos: fin de contrato, actualización de renta, seguros.
- App móvil (Expo) centrada en uso rápido: foto de factura, revisión del reparto, marcar cobros.

## Reglas de negocio

**Días de ocupación**

- Los días de entrada y de salida cuentan para el inquilino (ambos inclusive).
- Excepción: si en la misma habitación un inquilino sale y otro entra el mismo día, ese día lo paga solo quien entra.

**Reparto de suministros (igual en ambas modalidades)**

- Prorrateo por días: el importe diario se divide entre los inquilinos presentes ese día.
- Las habitaciones vacías no generan coste para la propietaria: su parte se reparte entre los presentes.
- Si un día no hay ningún inquilino, esa parte la asume la propietaria y aparece como "sin ocupar".

**Alquiler y habitaciones vacías**

- **Inmueble entero:** la renta de una habitación vacía se reparte a partes iguales entre los inquilinos presentes, durante los días que esté vacía.
- **Por habitaciones:** la renta de una habitación vacía la asume la propietaria.
- En la v1 la modalidad no se puede cambiar tras crear el inmueble. Si hiciera falta en el futuro, se hará con fecha de efecto, nunca de forma retroactiva.
- **Meses parciales** (entradas y salidas a mitad de mes): la propietaria elige por inmueble entre prorrateo por días o mes completo. Con mes completo, el mes de un relevo en una habitación se prorratea (en el futuro, la propietaria podría elegir).
- **Renta total:** es la suma de los precios de las habitaciones y es solo informativa para la propietaria.
- **Piso entero con un único inquilino:** se modela como un inmueble con una sola habitación, que representa la vivienda completa.

## Arquitectura y stack

Web primero, API-first, con el dominio en un paquete compartido para que la app móvil se añada después sin rehacer nada.

| Pieza | Decisión |
| --- | --- |
| Repositorio | Monorepo con pnpm y Turborepo |
| Dominio | `packages/domain`: TypeScript puro (motor de prorrateo), tests con Vitest |
| Contratos | `packages/contracts`: esquemas Zod, OpenAPI generado |
| API | `apps/api`: Hono sobre Node |
| Web | `apps/web`: Next.js (panel de la propietaria + enlace público del inquilino) |
| Móvil | `apps/mobile`: Expo, **fuera del MVP** |
| Base de datos | PostgreSQL en Neon (región UE), Drizzle ORM |
| Autenticación | Better Auth (usuarios en nuestra propia base de datos) |
| Enlace del inquilino | Token aleatorio, revocable, con caducidad opcional; sin cuenta |
| Ficheros | AWS S3 en región UE, bucket privado, URLs firmadas de corta duración |
| IA | Claude Haiku 5.5 vía AWS Bedrock, perfil de inferencia EU, detrás de la interfaz `InvoiceExtractor` |
| Hosting | Vercel para web y API, con funciones en Frankfurt. Plan gratuito en uso propio; plan de pago al haber clientes |

**Proveedores:** no hace falta que sean europeos; se exige que los datos estén en la UE y que cada proveedor tenga contrato de encargo (DPA). Criterio: calidad, coste y sencillez. Coste estimado en la fase 2: prácticamente 0 €/mes más céntimos de IA y almacenamiento. Postgres, S3 y Next.js son estándar, así que cambiar de proveedor no requiere tocar el código.

**RGPD desde el inicio:** medidas técnicas y organizativas en `docs/rgpd.md`. Datos en la UE, ficheros privados y cifrados, mínimo acceso, plazos de conservación y borrado de datos de inquilinos; del inquilino solo se guarda el nombre y, como documentos, el contrato y el justificante de la fianza, que nunca pasan por la IA. Informar a los inquilinos es obligación de cada propietaria, como lo sería sin la app; Inquilinus, como encargada del tratamiento, firma con cada una un contrato de encargo (borrador en `docs/legal/contrato-encargo.md`). Todo lo legal se valida con un asesor.

## Competencia y posicionamiento

La gestión básica de alquileres está cubierta por varias herramientas; el hueco está en el reparto de suministros transparente y automático.

| Herramienta | Qué ofrece (según su web o ficha) |
| --- | --- |
| [Homming](https://homming.com/en?p=9411) | Gestión de alquiler por habitaciones para gestores y propietarios |
| [Ublo](https://www.assurly.com/es/?p=6622) | Gestión de alquileres con precio según número de viviendas |
| [RentPackage](https://www.capterra.es/software/1081321/RentPackage) | Gratuito, habitaciones ilimitadas, contrato electrónico |
| [Rentila](https://apps.apple.com/mx/app/rentila/id403695251) | Plantillas de contrato y seguimiento de incidencias |

También hay apps más nuevas como ToRoomy y Hoozzee.

**Señal del problema:** en foros de alquiler son frecuentes los conflictos por el reparto de suministros, como inquilinos que reciben un Excel sin facturas o un cargo único sin desglose ([ejemplo 1](https://enalquiler.com/comunidad-alquiler/inquilinos/facturas-suministro-servicios-pisos-alquiler_6946.html), [ejemplo 2](https://enalquiler.com/comunidad-alquiler/inquilinos/casera-unico-cargo-cual-incluye-alquiler-agua-luz-gas-como-pedirle-haga-cargos-independientes_8651.html)).

**Posicionamiento propuesto:** la app más sencilla para propietarios pequeños, centrada en que el reparto de suministros sea automático y transparente para ambas partes.

Pendiente: probar a fondo Homming y RentPackage para ver hasta dónde llega su gestión de suministros.

## Monetización

Freemium con precio fijo por cuenta (spec 010):

- **Starter** (gratis): 1 inmueble y 5 facturas leídas por IA al mes (a revisar según la retención).
- **Plus:** 4,99 €/mes o 49,90 €/año con IVA incluido; hasta 3 inmuebles y sin límite práctico de IA.
- **Advanced:** 9,99 €/mes o 99,90 €/año con IVA incluido; hasta 10 inmuebles y sin límite práctico de IA.
- **Advanced de cortesía:** sin pago, para las propietarias de la beta.

Si una usuaria deja de pagar, pasa a Starter (y si baja de Advanced a Plus, a 3 inmuebles): no se borra nada, pero solo siguen activos los inmuebles que permite el plan (los elige una sola vez y no puede cambiarlos) y el resto quedan bloqueados hasta que suba de plan.

Solo en España al principio. Cobro con **Paddle** como vendedor oficial: gestiona el IVA y factura a las clientas, así que no hace falta programa de facturación propio. Si la app crece mucho, se valorará Stripe. Margen aproximado tras el IVA y la comisión de Paddle: en Plus, 3,37 € por suscripción mensual y 38 € por anual; en Advanced, 7,26 € y 77 €. Para cobrar hace falta darse de alta como autónoma o crear una sociedad (a confirmar con un gestor).

## Viabilidad

Técnicamente es muy viable y barata; como negocio es moderada y depende de destacar en el nicho.

| Aspecto | Valoración | Motivo |
| --- | --- | --- |
| Técnica | Alta | Las facturas de suministros son documentos estructurados; los modelos de visión actuales extraen bien periodo, importe y consumo |
| Coste de IA | Muy bajo | Céntimos o fracciones de céntimo por factura con un modelo ligero (a confirmar con los precios de Bedrock) |
| Uso propio | Excelente | Resuelve un problema real de la primera usuaria |
| Negocio | Moderado | Mercado competido; disposición a pagar estimada de 5-15 €/mes por propietario pequeño |

**Riesgos principales:**

- Diferenciarse frente a herramientas gratuitas o ya establecidas.
- Protección de datos: se manejan contratos de inquilinos, que contienen datos personales. Se minimiza todo lo demás (no se guardan DNI ni nóminas).
- Errores de lectura de la IA: la usuaria revisa siempre antes de generar el desglose.

## Estrategia y fases

Primero una versión mínima para uso propio; solo cuando funcione en el día a día se enseña a otros propietarios.

1. **Definir** ✅ — requisitos y alcance, modelo de datos, pantallas clave, stack. Cerrada el 5 de noviembre de 2026.
2. **MVP para mí (web)** — inmuebles, habitaciones, inquilinos y ocupaciones, lectura de facturas, reparto por días, desglose y enlace del inquilino. El registro de cuentas es libre desde el principio (email y contraseña o Google), así que los textos legales deben estar listos antes de difundir la app. *Paso siguiente cuando:* lleve unos meses de uso real.
3. **Validar con otros** — propietarios cercanos, grupos de caseros, recoger molestias, medir uso real; parte legal del RGPD. *Paso siguiente cuando:* alguien pida usarla o pagarla.
4. **Producto** — app móvil, resumen anual para la renta, recordatorios, suscripción. *Objetivo:* primeros clientes de pago.

## Pantallas del MVP

1. Panel principal: total pendiente y cobrado del mes, pendientes por inmueble e inquilino, avisos y una tarjeta por inmueble (spec 009).
2. Detalle del inmueble, en pestañas (spec 007, R15): Resumen con el timeline horizontal de alquiler, gastos e inquilinos, ventanas de detalle al pulsar y últimas actividades (spec 006 y 012); Cobros; Facturas; Inquilinos y habitaciones; Gastos; Ajustes.
3. Ficha del inquilino: datos, documentos, fianza, cobros y enlace.
4. Subir factura → revisar lo leído por la IA → ver el reparto y confirmar.
5. Cobros del inmueble (pestaña del detalle): por mes, quién ha pagado alquiler y gastos, con marcado en un toque y "Todo pagado" (spec 009).
6. Vista pública del inquilino (el enlace).

## Metodología

Spec-driven development con un formato propio y ligero: una carpeta `specs/` con un único fichero por funcionalidad (objetivo, reglas, casos de prueba, fuera de alcance, tareas). Convenciones en `specs/README.md`. Flujo de Git en `docs/flujo-git.md`. Plan por fases y tareas en `docs/plan.md`. El modelo de datos está en `docs/modelo-datos.md`.

## Preguntas abiertas

Ninguna por ahora.

## Contexto para Claude

Este documento es la base del proyecto en Claude y, más adelante, del repositorio en Claude Code.

- **Mercado:** España. Idiomas de la app: español (por defecto) e inglés, desde el MVP.
- **Estilo:** tono amable, serio y moderno; identidad «Patio» (verde y limón), tipografía Bricolage Grotesque y modo oscuro (`docs/estilo.md`).
- **Prioridad:** el reparto de suministros con IA es el diferencial; el resto debe ser simple.
- **Enfoque:** primero uso propio, después validación con otros propietarios. Evitar funcionalidades que no resuelvan un problema real observado.
- **Restricciones:** RGPD por diseño (datos en la UE); la IA propone y la usuaria revisa antes de que se genere ningún desglose.
- **Specs:** cortas y concretas; las reglas se escriben con casos de prueba numéricos.
- **Mantenimiento:** actualizar este documento cuando se tome una decisión o se responda una pregunta abierta.
