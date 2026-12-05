import { formatoMesCorto } from "./fechas";

type PanelConAtrasos = { pendientes: { inquilinos: { conceptos: { importe: number; atrasado: boolean }[] }[] }[] };

/** Spec 009, R1: cuánto de lo pendiente es de meses anteriores al actual (en céntimos). */
export function atrasadoDelPanel(panel: PanelConAtrasos): number {
  return panel.pendientes
    .flatMap((i) => i.inquilinos)
    .flatMap((q) => q.conceptos)
    .reduce((total, c) => (c.atrasado ? total + c.importe : total), 0);
}

/** Spec 009, R2: el mes de un concepto, abreviado; con el año si no es el del mes en curso. */
export function mesDeConcepto(mes: string, mesActual: string, idioma: string): string {
  const corto = formatoMesCorto(mes, idioma);
  const anio = mes.slice(0, 4);
  return anio === mesActual.slice(0, 4) ? corto : `${corto} ${anio}`;
}
