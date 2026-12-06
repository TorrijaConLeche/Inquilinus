import { ErrorValidacion } from './errores.ts';
import { aDia, type Fecha } from './fechas.ts';

/** Spec 003, R1: tamaño máximo del PDF de una factura (10 MB). */
export const TAMANO_MAXIMO_FACTURA = 10 * 1024 * 1024;

/** Spec 003, R1: solo PDF de hasta 10 MB. Se comprueba antes de llamar a la IA. */
export function validarFicheroFactura(fichero: { tipoMime: string; tamano: number }): void {
  if (fichero.tipoMime !== 'application/pdf') {
    throw new ErrorValidacion('FICHERO_INVALIDO', 'Solo se aceptan facturas en PDF');
  }
  if (!Number.isSafeInteger(fichero.tamano) || fichero.tamano <= 0 || fichero.tamano > TAMANO_MAXIMO_FACTURA) {
    throw new ErrorValidacion('FICHERO_INVALIDO', 'El PDF debe ocupar como máximo 10 MB');
  }
}

/**
 * Convierte un importe escrito ("87,45 €", "1.234,56", "87.45") en céntimos.
 * Devuelve `null` si no se puede interpretar sin ambigüedad: nunca se inventa un valor (spec 003, R4).
 */
export function importeDesdeTexto(texto: string): number | null {
  const limpio = texto.replace(/[\s€]|EUR/gi, '');
  if (!/^\d[\d.,]*$/.test(limpio)) return null;
  const ultimaComa = limpio.lastIndexOf(',');
  const ultimoPunto = limpio.lastIndexOf('.');
  let entera: string;
  let decimales = '';
  if (ultimaComa >= 0 && ultimoPunto >= 0) {
    const sep = Math.max(ultimaComa, ultimoPunto);
    entera = limpio.slice(0, sep).replace(/[.,]/g, '');
    decimales = limpio.slice(sep + 1);
  } else if (ultimaComa >= 0) {
    if (limpio.indexOf(',') !== ultimaComa) return null;
    entera = limpio.slice(0, ultimaComa);
    decimales = limpio.slice(ultimaComa + 1);
  } else if (ultimoPunto >= 0) {
    const grupos = limpio.split('.');
    const soloMiles = grupos.length > 1 && grupos.slice(1).every((g) => g.length === 3);
    if (soloMiles) {
      entera = grupos.join('');
    } else {
      if (grupos.length !== 2) return null;
      entera = grupos[0]!;
      decimales = grupos[1]!;
    }
  } else {
    entera = limpio;
  }
  if (!/^\d+$/.test(entera) || !/^\d{0,2}$/.test(decimales)) return null;
  const centimos = Number(entera) * 100 + Number(decimales.padEnd(2, '0'));
  return Number.isSafeInteger(centimos) ? centimos : null;
}

/** Lo que propone la IA o rellena el usuario antes de confirmar. Cualquier campo puede faltar. */
export interface BorradorFactura {
  tipoGastoId?: string | null;
  inicio?: Fecha | null;
  fin?: Fecha | null;
  /** Céntimos. */
  importe?: number | null;
}

export interface FacturaConfirmada {
  tipoGastoId: string;
  inicio: Fecha;
  fin: Fecha;
  importe: number;
}

/** Spec 003, R3, R4, R9 y R9b: todos los campos rellenos, periodo válido e importe de cero en adelante. */
export function validarConfirmacion(borrador: BorradorFactura): FacturaConfirmada {
  const { tipoGastoId, inicio, fin, importe } = borrador;
  if (!tipoGastoId || !inicio || !fin || importe === null || importe === undefined) {
    throw new ErrorValidacion('CAMPO_OBLIGATORIO', 'Faltan datos de la factura: tipo de gasto, periodo o importe');
  }
  if (aDia(fin) < aDia(inicio)) {
    throw new ErrorValidacion('PERIODO_INVALIDO', 'La fecha de fin es anterior a la de inicio');
  }
  if (!Number.isSafeInteger(importe) || importe < 0) {
    throw new ErrorValidacion('IMPORTE_INVALIDO', 'El importe debe ser un número entero de céntimos, cero o mayor');
  }
  return { tipoGastoId, inicio, fin, importe };
}

export interface FacturaExistente {
  id: string;
  tipoGastoId: string;
  inicio: Fecha;
  fin: Fecha;
}

/**
 * Spec 003, R6: facturas del mismo tipo de gasto cuyo periodo comparte al menos un día con el de la nueva.
 * Devuelve sus ids; el usuario decide si continúa.
 */
export function facturasSolapadas(
  nueva: { tipoGastoId: string; inicio: Fecha; fin: Fecha },
  existentes: readonly FacturaExistente[],
  excluirId?: string,
): string[] {
  const ini = aDia(nueva.inicio);
  const fin = aDia(nueva.fin);
  return existentes
    .filter((f) => f.id !== excluirId && f.tipoGastoId === nueva.tipoGastoId)
    .filter((f) => aDia(f.inicio) <= fin && ini <= aDia(f.fin))
    .map((f) => f.id);
}

/** Spec 003, R1: hasta 20 PDF por subida. */
export const MAXIMO_FACTURAS_POR_LOTE = 20;

/** Spec 003, R1: entre 1 y 20 PDF por subida; si son más, se rechaza la subida entera (C16). */
export function validarTamanoLote(cantidad: number): number {
  if (!Number.isSafeInteger(cantidad) || cantidad < 1 || cantidad > MAXIMO_FACTURAS_POR_LOTE) {
    throw new ErrorValidacion('DEMASIADAS_FACTURAS', `Se pueden subir de 1 a ${MAXIMO_FACTURAS_POR_LOTE} facturas a la vez`);
  }
  return cantidad;
}

/** Lo que devuelve el extractor (spec 003, R2): cualquier campo puede faltar. */
export interface LecturaFactura {
  inicio?: string | null;
  fin?: string | null;
  /** Céntimos. */
  importe?: number | null;
  /** Nombre del tipo de gasto sugerido, de entre los del inmueble. */
  tipoGasto?: string | null;
}

export interface PropuestaFactura {
  inicio: Fecha | null;
  fin: Fecha | null;
  importe: number | null;
  /** Id del tipo de gasto del inmueble que encaja con la sugerencia, o null. */
  tipoGastoId: string | null;
}

/**
 * Spec 003, R2–R4: deja solo lo que la IA ha leído bien. Una fecha que no existe,
 * un periodo al revés, un importe que no es un entero positivo o un tipo que no es
 * del inmueble se quedan vacíos: nunca se inventa un valor.
 */
export function normalizarLectura(
  lectura: LecturaFactura,
  tiposGasto: readonly { id: string; nombre: string }[],
): PropuestaFactura {
  const fecha = (valor: string | null | undefined): Fecha | null => {
    if (!valor) return null;
    try {
      aDia(valor);
      return valor;
    } catch {
      return null;
    }
  };
  let inicio = fecha(lectura.inicio);
  let fin = fecha(lectura.fin);
  if (inicio && fin && aDia(fin) < aDia(inicio)) {
    inicio = null;
    fin = null;
  }
  const importe =
    typeof lectura.importe === 'number' && Number.isSafeInteger(lectura.importe) && lectura.importe > 0 ? lectura.importe : null;
  const sugerido = (lectura.tipoGasto ?? '').trim().toLocaleLowerCase('es');
  const tipo = sugerido ? tiposGasto.find((t) => t.nombre.trim().toLocaleLowerCase('es') === sugerido) : undefined;
  return { inicio, fin, importe, tipoGastoId: tipo?.id ?? null };
}
