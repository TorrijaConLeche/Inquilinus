// Spec 003, R13b: revisión una a una de las facturas de un lote, en una ventana.
// `orden` son las facturas con que se abrió la ventana; `pendientes`, las que siguen por revisar.

/** Las que quedan por revisar, en el orden de la ventana. */
export function quedan(orden: readonly string[], pendientes: ReadonlySet<string>): string[] {
  return orden.filter((id) => pendientes.has(id));
}

/**
 * Tras confirmar o descartar `id`: la siguiente que queda por revisar (la de después y,
 * tras la última, la primera que quede), o null si ya no queda ninguna.
 */
export function siguienteTras(orden: readonly string[], pendientes: ReadonlySet<string>, id: string): string | null {
  const desde = orden.indexOf(id);
  const despues = [...orden.slice(desde + 1), ...orden.slice(0, Math.max(desde, 0))];
  return despues.find((otra) => otra !== id && pendientes.has(otra)) ?? null;
}

/** Posición de `id` entre las que quedan («2 de 5») y sus vecinas para «‹» y «›». */
export function posicion(
  orden: readonly string[],
  pendientes: ReadonlySet<string>,
  id: string,
): { numero: number; total: number; anterior: string | null; siguiente: string | null } {
  const lista = quedan(orden, pendientes);
  const i = lista.indexOf(id);
  return {
    numero: i + 1,
    total: lista.length,
    anterior: i > 0 ? lista[i - 1]! : null,
    siguiente: i >= 0 && i < lista.length - 1 ? lista[i + 1]! : null,
  };
}
