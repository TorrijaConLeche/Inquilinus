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

/** R16c: el estado de las cuatro casillas de la ficha de un inquilino. */
export type EstadoEnlace = "activo" | "caducado" | "falta";
export type CasillasInquilino = {
  contrato: boolean;
  fianza: { importe: number; devuelta: boolean } | null;
  justificante: boolean;
  enlace: EstadoEnlace;
};

export function casillasInquilino(inquilino: {
  documentos: readonly { tipo: string }[];
  fianza: { importe: number; devueltaEn: string | null } | null;
  enlace: { disponible: boolean } | null;
}): CasillasInquilino {
  return {
    contrato: inquilino.documentos.some((d) => d.tipo === "contrato"),
    fianza: inquilino.fianza && { importe: inquilino.fianza.importe, devuelta: inquilino.fianza.devueltaEn !== null },
    justificante: inquilino.documentos.some((d) => d.tipo === "justificante_fianza"),
    enlace: inquilino.enlace === null ? "falta" : inquilino.enlace.disponible ? "activo" : "caducado",
  };
}

/**
 * R16c: la estancia que resume la ficha. La de hoy («desde»); si no hay, la próxima
 * («entra»); si no, la última que terminó («hasta»).
 */
export function estanciaDeFicha<E extends { entrada: string; salida: string | null }>(
  estancias: readonly E[],
  hoy: string,
): { estancia: E; momento: "desde" | "entra" | "hasta" } | null {
  const hoyEn = estancias.find((e) => e.entrada <= hoy && (e.salida === null || e.salida >= hoy));
  if (hoyEn) return { estancia: hoyEn, momento: "desde" };
  const proxima = [...estancias].filter((e) => e.entrada > hoy).sort((a, b) => a.entrada.localeCompare(b.entrada))[0];
  if (proxima) return { estancia: proxima, momento: "entra" };
  const ultima = [...estancias].sort((a, b) => (b.salida ?? "").localeCompare(a.salida ?? ""))[0];
  return ultima ? { estancia: ultima, momento: "hasta" } : null;
}

/**
 * R15b: cuántas cosas pendientes avisa cada pestaña. Facturas: las facturas por revisar.
 * Cobros: los conceptos sin pagar de meses anteriores al actual (spec 009, R7).
 */
export function avisosPestanas(
  panel: {
    avisos: { porRevisar: readonly { inmuebleId: string; facturas: number }[] };
    pendientes: readonly { inmuebleId: string; inquilinos: readonly { conceptos: readonly { mes: string }[] }[] }[];
  },
  inmuebleId: string,
  mesActual: string,
): { facturas: number; cobros: number } {
  const facturas = panel.avisos.porRevisar.find((a) => a.inmuebleId === inmuebleId)?.facturas ?? 0;
  const cobros = (panel.pendientes.find((p) => p.inmuebleId === inmuebleId)?.inquilinos ?? [])
    .flatMap((q) => q.conceptos)
    .filter((c) => c.mes < mesActual).length;
  return { facturas, cobros };
}
