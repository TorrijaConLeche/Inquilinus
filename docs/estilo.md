# Estilo visual e idiomas

Estado: aprobado (versión 2, identidad «Patio», tarea 7.3b)

La web aplica esta versión en la tarea 7.3c. Hasta entonces sigue con la versión 1 (paleta Salvia y Figtree). Lo que cambia está en «Cambios respecto a Salvia».

## Nombre

**Inquilinus** (del latín, "inquilino"). Marca comprobada en OEPM y EUIPO (tarea 1.1). Dominio: `inquilinus.es` (registrado en DonDominio); la dirección de la app es `https://www.inquilinus.es` y `inquilinus.es` redirige a ella. En textos la marca se escribe «inquilinus.es»; en el logo, solo «inquilinus». `inquilinus.com` está ocupado y la alternativa se decide en la tarea 6.9.

## Tono

Amable, serio y moderno. La app habla claro y sin tecnicismos, transmite calma con el dinero y nunca culpa a nadie ("Pendiente", no "Impagado").

## Identidad: Patio

Evolución de Salvia con más carácter. El verde se vuelve más hondo y aparece un amarillo limón, como el de un patio con su limonero: tranquila, cercana y reconocible. Se eligió entre tres direcciones (A Patio, B Reparto, C Llave) que se compararon con la paleta en claro y oscuro, una factura repartida y un cobro. Se queda con los colores y la forma de A y toma de B la tipografía, el logo y la barra de reparto.

- El verde es el color de la acción: botones, enlaces y lo que está activo.
- El limón es un detalle, nunca texto ni fondo grande: tramos del reparto, avisos de atraso, el logo.
- La marca es lo que hace la app: repartir. El logo y la barra de reparto comparten la misma idea y los mismos colores.
- Superficies limpias, bordes finos y cifras bien alineadas. La personalidad la ponen el color, la tipografía y la barra de reparto, no la decoración.

## Logo

**Casa repartida** (tarea 7.3d), elegido entre tres propuestas: La i, Casa repartida y El recibo. Sustituye al provisional de franjas en un cuadrado, del que conserva la idea y los colores.

- **Símbolo:** una casa de esquinas redondeadas partida en tres franjas verticales, como una factura repartida.
  - En una caja de 40 × 40, la casa es el polígono (20, 6,5), (35, 18,5), (35, 34), (5, 34) y (5, 18,5), trazado con 4 de grosor y uniones redondas. Queda de x = 3 a x = 37 y de y = 4,5 a y = 36.
  - Franjas de izquierda a derecha: de 0 a 12,2 en `reparto-3`, de 14,2 a 30 en `reparto-1` y de 32 a 40 en `reparto-2`, con 2 de separación. Dentro de la casa, sus anchos guardan la proporción 11, 19 y 6.
  - La franja ancha lleva la cumbrera, así el tejado queda entero. El limón va en la franja estrecha, como detalle.
  - En oscuro usa los valores oscuros de esos tokens.
- **Nombre:** «inquilinus» en minúsculas y sin el dominio, Bricolage Grotesque 800, espaciado de letra un poco negativo (−0,03 em), color `texto`.
- El símbolo va a la izquierda del nombre, con una separación de un cuarto de su alto. Tamaño mínimo del símbolo: 20 px.
- El símbolo solo sirve también de favicon.
- Se descartaron La i (la i de inquilino en un cuadrado verde con el punto en limón), El recibo (un recibo con tres líneas de distinto largo) y la puerta en arco de la dirección A.

## Eslogan

**«Facturas repartidas, cuentas claras.»** En inglés, «Split bills, clear accounts.». Se eligió entre tres: «Cada uno paga sus días.» y «Alquila con calma.» fueron los otros.

- Se escribe en Bricolage Grotesque 800, grande y con espaciado de letra un poco negativo (−0,03 em).
- Debajo lleva una barra de reparto corta y decorativa: tres tramos de 19, 11 y 6 en `reparto-1`, `reparto-2` y `reparto-3`, de 10 px de alto y 3 px de separación.
- En la web es el titular de la portada (spec 013, R3).

## Paleta: Patio

| Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `primario` | `#1F6E5C` | `#6CCBB0` | Botones, enlaces, elementos activos |
| `primario-suave` | `#E2F0EA` | `#1F3D35` | Fondos de etiquetas, avisos de éxito |
| `primario-texto` | `#164F42` | `#C4EEDF` | Texto sobre `primario-suave` |
| `acento` | `#E3B83F` | `#E3B83F` | Detalles puntuales, nunca texto |
| `fondo` | `#F3F6F3` | `#0F1714` | Fondo de página |
| `superficie` | `#FFFFFF` | `#18221E` | Tarjetas y ventanas |
| `texto` | `#16231F` | `#EAF2EE` | Texto principal |
| `texto-suave` | `#56655F` | `#98ABA4` | Texto secundario |
| `borde` | `texto` al 12 % | `texto` al 12 % | Separadores y bordes de tarjetas (decorativos) |
| `borde-fuerte` | `texto` al 50 % | `texto` al 50 % | Bordes de campos y botones secundarios |
| `sobre-primario` | = `superficie` | = `superficie` | Texto sobre `primario` |
| `error` | `#B3403A` | `#F2A49C` | Textos y bordes de error |
| `error-suave` | `#FBECEB` | `#3A2422` | Fondo de los avisos de error |
| `entrada` | `#2E8540` | `#6FD18A` | Entradas en el timeline (spec 006, R5) |
| `salida` | = `error` | = `error` | Salidas en el timeline (spec 006, R5) |

- Los mismos nombres de token que en la versión 1: la 7.3c cambia valores, no componentes.
- `borde` y `borde-fuerte` se definen con `color-mix` sobre `texto`, así se adaptan solos al tema.
- Los colores de los tipos de gasto (spec 006, R7) son una paleta aparte, distinta de `primario` y del color reservado al alquiler. Ver «Colores de gasto».
- Estados: éxito (`primario-suave` con `primario-texto`), aviso (`acento` al 30 % con `texto`) y error (`error-suave` con `error`), siempre con texto o icono, nunca solo el color (spec 006, R9).

### Contraste comprobado (WCAG 2.1 AA)

Texto normal al menos 4,5:1; bordes de campos y elementos gráficos al menos 3:1 (WCAG 1.4.11).

| Par | Claro | Oscuro |
| --- | --- | --- |
| `texto` sobre `fondo` / `superficie` | 14,9 / 16,2 | 16,0 / 14,3 |
| `texto-suave` sobre `fondo` / `superficie` | 5,6 / 6,1 | 7,5 / 6,8 |
| `primario` (enlaces) sobre `fondo` / `superficie` | 5,6 / 6,1 | 9,4 / 8,4 |
| `primario` sobre `primario-suave` | 5,2 | 6,1 |
| `sobre-primario` sobre `primario` (botones) | 6,1 | 8,4 |
| `primario-texto` sobre `primario-suave` | 8,0 | 9,4 |
| `error` sobre `fondo` / `superficie` | 5,2 / 5,7 | 9,2 / 8,2 |
| `error` sobre `error-suave` | 4,9 | 7,3 |
| `texto` sobre `acento` al 30 % | 13,5 | 7,3 |
| `entrada` sobre `fondo` / `superficie` (gráfico) | 4,2 / 4,6 | 9,7 / 8,7 |
| `borde-fuerte` sobre `superficie` / `fondo` (gráfico) | 3,2 / 3,1 | 4,6 / 4,8 |

`acento` no lleva texto encima ni se usa como texto (1,9:1 sobre blanco). La versión 1 tenía `borde-fuerte` al 28 %, por debajo de 3:1; ahora es al 50 %.

## Colores de gasto

Cada color tiene dos tokens: `gasto-<color>` (puntos, bordes y marcas) y `gasto-<color>-suave` (relleno de barras y etiquetas, con `texto` encima). El alquiler usa `alquiler` y `alquiler-suave`, un gris neutro que no se ofrece para gastos.

| Color | Claro | Claro suave | Oscuro | Oscuro suave |
| --- | --- | --- | --- | --- |
| `ambar` | `#B7791F` | `#FBEFD9` | `#E3A94F` | `#3A2E19` |
| `azul` | `#3B6FC4` | `#E3ECFA` | `#7FA6EB` | `#1F2C44` |
| `violeta` | `#7B5CC4` | `#EEE8FA` | `#AE95EE` | `#2D2544` |
| `rosa` | `#C2477F` | `#FAE6EF` | `#EB8DB7` | `#42232F` |
| `turquesa` | `#1C8EA6` | `#DDF2F6` | `#5CC3D8` | `#17363D` |
| `oliva` | `#7C8B2B` | `#EFF2DC` | `#B9C85E` | `#2F3319` |
| `coral` | `#D0603F` | `#FCE8E1` | `#F09A7E` | `#43271F` |
| `granate` | `#9B2C45` | `#F6E1E6` | `#E5606E` | `#45191E` |
| `alquiler` | `#6B7270` | `#ECEDEC` | `#A7AFAC` | `#2A302E` |

- Los valores no cambian respecto a la versión 1. Se han vuelto a comprobar con las nuevas `superficie` y `texto` y siguen cumpliendo.
- Los colores fuertes contrastan al menos 3:1 con `superficie` (elementos gráficos, WCAG 1.4.11); `texto` sobre cada `-suave` contrasta al menos 4,5:1. Lo comprueba un test de la web.
- Ninguno coincide con `primario` (R7). El más cercano es `turquesa`, que tira a azul frente al verde de `primario` y siempre va con su nombre.
- El color nunca va solo: siempre acompaña al nombre del tipo de gasto (spec 006, R9).

## Barra de reparto

El elemento propio de la marca, tomado de la dirección B: una barra gruesa partida en tramos, uno por parte del reparto, del ancho proporcional a su importe.

| Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `reparto-1` | `#1F6E5C` | `#C4EEDF` | Primer tramo (y franja ancha del logo) |
| `reparto-2` | `#E3B83F` | `#E3B83F` | Segundo tramo (y franja estrecha del logo, la del limón) |
| `reparto-3` | `#4A9E86` | `#3E9E84` | Tercer tramo (y franja izquierda del logo) |
| `reparto-sin-ocupar` | `#D5DCD9` | `#34413C` | Días sin nadie, que asume la propietaria |

- **Dónde:** en el reparto de una factura que ve la propietaria (spec 001, R10–R14) y en el panel principal, con lo pendiente de cada inmueble repartido por inquilino (spec 009, R2). En el enlace del inquilino **nunca** con las partes de los demás (spec 004, R7b): allí solo va una variante, la de **sus tramos de días** en cada gasto (spec 004, R7), con un tramo por periodo del ancho de sus días y su importe en texto debajo.
- **Forma:** 24 px de alto (10 px en el panel, donde acompaña y no es protagonista), esquinas de 6 px, 3 px de separación entre tramos. Los tramos van en el mismo orden que la lista de partes y usan `reparto-1`, `reparto-2` y `reparto-3` en ciclo; con más de tres partes el color se repite, pero nunca en dos tramos vecinos.
- **Nunca va sola:** debajo está la lista de partes, y cada fila lleva un cuadrado de 12 px con el color de su tramo, el nombre y el importe. La barra es un apoyo visual: toda la información está en texto, así que va oculta para lectores de pantalla y sus tramos claros no necesitan 3:1 con la superficie.
- Los tramos vecinos se distinguen también por su claridad, no solo por el tono (entre 1,5:1 y 3,3:1 entre sí).

## Modo oscuro

Desde el MVP. Sigue por defecto el ajuste del dispositivo y se puede fijar en los ajustes. Todos los colores se usan a través de tokens; nunca valores sueltos en los componentes. El oscuro no es negro puro: fondo y superficie llevan un poco del verde de la marca.

## Tipografía

- **Bricolage Grotesque** (Google Fonts, licencia OFL), autoalojada con `next/font` como hoy: se descarga al compilar y la sirve la propia app, sin peticiones a Google.
- Fuente variable con tamaño óptico (`opsz`): en tamaños pequeños es sobria y legible, y en los grandes gana carácter sola.
- Pesos: 400 para el texto, 600 para títulos de tarjeta, botones e importes, y 800 para los títulos de página y el nombre del logo.
- La variable CSS pasa a llamarse `--fuente` (antes `--fuente-figtree`), para no atarla a una familia concreta.
- Cifras tabulares (`font-variant-numeric: tabular-nums`) en importes y tablas, para que las columnas se alineen.
- Escala: 14 px texto auxiliar, 16 px texto, 20 px títulos de tarjeta, 26–28 px importes destacados, 34–40 px títulos de página. Títulos de 800 con un espaciado de letra un poco negativo (−0,02 em).

## Forma

- Esquinas redondeadas: 10 px en controles (`radio-control`), 16 px en tarjetas (`radio-tarjeta`) y 24 px en ventanas (`radio-ventana`).
- Bordes finos de 1 px, sin sombras marcadas ni degradados.
- Controles de al menos 44 px de alto.
- La barra de reparto lleva su propia forma (ver «Barra de reparto»).

## Pestañas

Las del detalle del inmueble (spec 007, R15 y R15b).

- **Activa:** texto en `texto` y, debajo, las **tres franjas del logo** (19, 11 y 6 partes, 2 px de separación, 4 px de alto, esquinas de 2 px) en `reparto-1`, `reparto-2` y `reparto-3`. Al llegar a una pestaña las franjas crecen de izquierda a derecha en 0,25 s; sin animación si el dispositivo pide menos movimiento. La pestaña activa también se distingue por el color del texto y se anuncia con `aria-current`.
- **Resto:** texto en `texto-suave`, sin fondo; al pasar por encima, `texto`.
- **Aviso de pendientes:** una pastilla ámbar (`acento`) de 20 px de alto con el número en `sobre-acento` (`#16231F` en claro y en oscuro, 9:1 sobre el ámbar). El número ya es texto, así que la forma no necesita 3:1 con la superficie.
- La fila entera lleva una línea `borde` debajo, sobre la que se apoyan las franjas.

## Cambios respecto a Salvia (para la 7.3c)

- Nuevos valores de `primario`, `primario-suave`, `primario-texto`, `acento`, `fondo`, `superficie`, `texto` y `texto-suave` en claro y oscuro.
- `borde-fuerte` del 28 % al 50 % de `texto`.
- `error`, `error-suave`, `entrada`, `salida` y los colores de gasto no cambian.
- Radios de 8, 12 y 16 px a 10, 16 y 24 px.
- Figtree pasa a Bricolage Grotesque; `--fuente-figtree` pasa a `--fuente`.
- Tokens nuevos: `reparto-1`, `reparto-2`, `reparto-3` y `reparto-sin-ocupar`.
- Logo provisional (símbolo de franjas y nombre) en la cabecera, en el enlace del inquilino y como favicon.
- Barra de reparto en el reparto de cada factura.
- El test de colores de la web añade las comprobaciones de la tabla de contraste.

## Idiomas

- Desde el MVP, la app está en **español** e **inglés**. El español es el idioma por defecto.
- Ningún texto de interfaz va escrito directamente en los componentes: todos salen de los ficheros de traducción (`es`, `en`).
- Fechas, importes y números se formatean según el idioma (`1.030,45 €` en español, `€1,030.45` en inglés). La moneda es siempre el euro.
- La propietaria elige su idioma en los ajustes (por defecto, el del navegador).
- La vista del inquilino (spec 004) usa el idioma de su navegador y tiene un selector es/en.
- Los nombres que crea la usuaria (inmuebles, habitaciones, tipos de gasto) no se traducen.
- El código y los nombres de dominio siguen en español.
