// Navegación y resúmenes del detalle del inmueble (spec 007, R15–R16b; spec 009, R8).
// Funciones puras, sin React, para poder probarlas.

/** R15: las pestañas, en orden, con su ruta bajo `/inmuebles/<id>`. */
export const PESTANAS_INMUEBLE = [
  { clave: "resumen", ruta: "" },
  { clave: "cobros", ruta: "/cobros" },
  { clave: "facturas", ruta: "/facturas" },
  { clave: "inquilinos", ruta: "/inquilinos" },
  { clave: "gastos", ruta: "/gastos" },
  { clave: "ajustes", ruta: "/ajustes" },
] as const;

export type PestanaInmueble = (typeof PESTANAS_INMUEBLE)[number]["clave"];

/** R15: la pestaña activa para una dirección del inmueble. El histórico cuenta como Resumen. */
export function pestanaActiva(direccion: string, inmuebleId: string): PestanaInmueble {
  const base = `/inmuebles/${inmuebleId}`;
  const resto = direccion.startsWith(base) ? direccion.slice(base.length) : "";
  const segmento = resto.split(/[/?#]/).filter(Boolean)[0] ?? "";
  return PESTANAS_INMUEBLE.find((p) => p.ruta === `/${segmento}`)?.clave ?? "resumen";
}

/** R16: las vistas de Facturas. */
export const VISTAS_FACTURAS = ["revisar", "liquidaciones", "todas"] as const;
export type VistaFacturas = (typeof VISTAS_FACTURAS)[number];

/** R16: la vista pedida en la dirección; si no hay, Por revisar cuando hay algo que revisar y si no, Liquidaciones. */
export function vistaFacturas(pedida: string | undefined, porRevisar: number): VistaFacturas {
  if (VISTAS_FACTURAS.includes(pedida as VistaFacturas)) return pedida as VistaFacturas;
  return porRevisar > 0 ? "revisar" : "liquidaciones";
}

/** R16b: cuántas partes de una factura están pagadas, de cuántas. */
export function partesPagadas(partes: { pagadoEn: string | null }[]): { pagadas: number; total: number } {
  return { pagadas: partes.filter((p) => p.pagadoEn).length, total: partes.length };
}

/** Spec 009, R8: el total del mes de un inquilino y lo que le falta por pagar, en céntimos. */
export function resumenMes(conceptos: { importe: number; pagadoEn: string | null }[]): { total: number; pendiente: number } {
  return {
    total: conceptos.reduce((suma, c) => suma + c.importe, 0),
    pendiente: conceptos.filter((c) => !c.pagadoEn).reduce((suma, c) => suma + c.importe, 0),
  };
}
