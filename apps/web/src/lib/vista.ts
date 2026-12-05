import type { VistaInquilino } from "@inquilinus/contracts";

type Cobro = VistaInquilino["cobros"][number];
type Gasto = VistaInquilino["gastos"][number];
type Liquidacion = VistaInquilino["liquidaciones"][number];

export type LineaPendiente =
  | { tipo: "alquiler"; clave: string; mes: string; importe: number; atrasado: boolean; cobro: Cobro }
  | { tipo: "gasto"; clave: string; mes: string; importe: number; atrasado: boolean; gasto: Gasto }
  | { tipo: "liquidacion"; clave: string; mes: string; importe: number; atrasado: boolean; liquidacion: Liquidacion; gastos: Gasto[] };

export type LineaPagada =
  | { tipo: "alquiler"; clave: string; fecha: string; filtro: string; cobro: Cobro }
  | { tipo: "gasto"; clave: string; fecha: string; filtro: string; gasto: Gasto }
  | { tipo: "liquidacion"; clave: string; fecha: string; filtro: string; liquidacion: Liquidacion; gastos: Gasto[] }
  | { tipo: "fianza"; clave: string; fecha: string; filtro: string; fianza: NonNullable<VistaInquilino["fianza"]> };

/**
 * Spec 004, R5: cada cosa que le falta por pagar. Los gastos de una liquidación van
 * juntos en su línea, con lo que falta de ella. Lo de meses anteriores al actual,
 * primero y marcado como atrasado; dentro de cada grupo, por mes. La suma es el total.
 */
export function lineasPendientes(vista: VistaInquilino, mesActual: string): LineaPendiente[] {
  const lineas: LineaPendiente[] = [
    ...vista.cobros
      .filter((c) => !c.pagadoEn)
      .map((c) => ({ tipo: "alquiler" as const, clave: `c-${c.id}`, mes: c.mes, importe: c.importe, atrasado: c.mes < mesActual, cobro: c })),
    ...vista.gastos
      .filter((g) => !g.pagadoEn && !g.liquidacionId)
      .map((g) => ({ tipo: "gasto" as const, clave: `g-${g.parteId}`, mes: g.mes, importe: g.importe, atrasado: g.mes < mesActual, gasto: g })),
    ...vista.liquidaciones.flatMap((l) => {
      const gastos = vista.gastos.filter((g) => g.liquidacionId === l.id);
      // Lo que falta, de sus gastos sin pagar: así la suma de las líneas es siempre el total.
      const importe = gastos.filter((g) => !g.pagadoEn).reduce((total, g) => total + g.importe, 0);
      return importe > 0
        ? [{ tipo: "liquidacion" as const, clave: `l-${l.id}`, mes: l.mes, importe, atrasado: l.mes < mesActual, liquidacion: l, gastos }]
        : [];
    }),
  ];
  return lineas.sort((a, b) => Number(b.atrasado) - Number(a.atrasado) || a.mes.localeCompare(b.mes));
}

/**
 * Spec 004, R6: lo ya pagado y la fianza, lo más reciente primero. Una liquidación solo
 * entra cuando está pagada del todo; sus gastos van dentro de ella, no sueltos.
 * `filtro` es el valor del selector «Qué» (R6b): «alquiler», el tipo de gasto,
 * «liquidaciones» o «fianza».
 */
export function lineasPagadas(vista: VistaInquilino): LineaPagada[] {
  const pagadas = new Set(vista.liquidaciones.filter((l) => l.estado === "pagada").map((l) => l.id));
  const lineas: LineaPagada[] = [
    ...vista.cobros
      .filter((c) => c.pagadoEn)
      .map((c) => ({ tipo: "alquiler" as const, clave: `c-${c.id}`, fecha: c.fechaCobro, filtro: "alquiler", cobro: c })),
    ...vista.gastos
      .filter((g) => g.pagadoEn && !g.liquidacionId)
      .map((g) => ({ tipo: "gasto" as const, clave: `g-${g.parteId}`, fecha: g.periodoFin, filtro: g.tipoGastoId ?? "", gasto: g })),
    ...vista.liquidaciones
      .filter((l) => pagadas.has(l.id))
      .map((l) => ({
        tipo: "liquidacion" as const,
        clave: `l-${l.id}`,
        fecha: `${l.mes}-28`,
        filtro: "liquidaciones",
        liquidacion: l,
        gastos: vista.gastos.filter((g) => g.liquidacionId === l.id),
      })),
    ...(vista.fianza
      ? [
          {
            tipo: "fianza" as const,
            clave: "fianza",
            fecha: vista.fianza.devueltaEn ?? vista.fianza.recibidaEn ?? "0000-00-00",
            filtro: "fianza",
            fianza: vista.fianza,
          },
        ]
      : []),
  ];
  return lineas.sort((a, b) => b.fecha.localeCompare(a.fecha));
}
