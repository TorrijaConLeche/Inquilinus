# 013 · Portada

Estado: aprobada · Paquetes: `apps/web` (usa el reparto de `packages/domain`, spec 001)

## Objetivo

Que quien llega a Inquilinus entienda en un vistazo qué hace distinto: lee la factura con IA y la reparte por días entre los inquilinos, con el cálculo a la vista. Y que desde ahí pueda crear su cuenta, entrar o ver los precios.

## Reglas

- **R1** — La portada está en `/`, es pública y se ve con o sin sesión, en español e inglés.
- **R2** — Lleva una **cabecera pública**, la misma que la página de precios (spec 010, R16) y las pantallas de registro y acceso (spec 008, R4b): el logo, que lleva a `/`, y el enlace a Precios. Sin sesión, también «Entrar» y «Crear cuenta». Con sesión, en su lugar, «Ir a mi panel».
- **R3** — Arriba, el eslogan como titular («Facturas repartidas, cuentas claras.», docs/estilo.md, «Eslogan») con su barra de reparto corta debajo, y una frase que explica el reparto por días con IA. Debajo, las acciones: sin sesión, «Empezar gratis» (al registro) y «Ver precios»; con sesión, «Ir a mi panel» y «Ver precios».
- **R4** — Al lado (debajo en el móvil), una **factura de ejemplo**: luz del 1 al 30 de septiembre de 2026, 90,00 €, con tres inquilinos ficticios. Ana y Bruno están todo el mes y Carla entra el 11. El reparto se calcula con la misma función que la app (spec 001), nunca se escribe a mano. Se muestra con la barra de reparto (docs/estilo.md) y, por inquilino, sus días y su importe.
- **R5** — Debajo, tres puntos cortos: los cobros del mes de un vistazo (spec 009), un enlace para cada inquilino con su parte y su cálculo (spec 004) y los datos alojados en la UE.
- **R6** — Un **pie** con Términos de uso y Política de privacidad, el mismo en la página de precios.
- **R7** — Tras borrar la cuenta (`/?cuenta=borrada`, sin sesión), arriba se ve el aviso de que se ha borrado (spec 008, R14).

## Casos de prueba

| # | Caso | Resultado esperado |
| --- | --- | --- |
| C1 | Factura de ejemplo (R4) | Ana 30 días, 35,00 €; Bruno 30 días, 35,00 €; Carla 20 días, 20,00 €; sin ocupar, 0 €; la suma es 90,00 € |
| C2 | Cabecera sin sesión y con sesión (R2) | Sin sesión: Precios, Entrar y Crear cuenta. Con sesión: Precios e Ir a mi panel |

## Fuera de alcance

- Capturas de la app, testimonios o cifras de uso: no hay ninguna real todavía.
- Blog, ayuda o contacto.

## Tareas

- [x] Cabecera y pie públicos, compartidos con la página de precios (R2, R6)
- [x] Portada con titular, factura de ejemplo calculada y tres puntos (R3–R5, R7)
- [x] Tests C1 y C2
- [x] El eslogan como titular, con su barra (R3)
