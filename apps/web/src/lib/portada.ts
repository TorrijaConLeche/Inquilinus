import { repartirSuministro } from "@inquilinus/domain";

/**
 * Spec 013, R4: la factura de ejemplo de la portada. Inquilinos ficticios; el reparto
 * sale de la misma función que usa la app (spec 001), nunca escrito a mano.
 */
const EJEMPLO = {
  inicio: "2026-09-01",
  fin: "2026-09-30",
  importe: 9000,
  inquilinos: [
    { id: "ana", nombre: "Ana", habitacionId: "h1", entrada: "2026-03-01" },
    { id: "bruno", nombre: "Bruno", habitacionId: "h2", entrada: "2026-06-15" },
    { id: "carla", nombre: "Carla", habitacionId: "h3", entrada: "2026-09-11" },
  ],
} as const;

export type ParteEjemplo = { nombre: string; dias: number; importe: number; entrada: string | null };

export function facturaDeEjemplo(): {
  inicio: string;
  fin: string;
  importe: number;
  partes: ParteEjemplo[];
  sinOcupar: number;
} {
  const resultado = repartirSuministro({
    inicio: EJEMPLO.inicio,
    fin: EJEMPLO.fin,
    importe: EJEMPLO.importe,
    ocupaciones: EJEMPLO.inquilinos.map((i) => ({ habitacionId: i.habitacionId, inquilinoId: i.id, entrada: i.entrada })),
  });
  const partes = EJEMPLO.inquilinos.map((i) => {
    const linea = resultado.lineas.find((l) => l.inquilinoId === i.id);
    // Solo se cuenta la entrada si cae dentro del periodo: «entró el 11».
    const entrada = i.entrada > EJEMPLO.inicio ? i.entrada : null;
    return { nombre: i.nombre, dias: linea?.dias ?? 0, importe: linea?.importe ?? 0, entrada };
  });
  return { inicio: EJEMPLO.inicio, fin: EJEMPLO.fin, importe: EJEMPLO.importe, partes, sinOcupar: resultado.sinOcupar.importe };
}

export type EnlacePublico = "precios" | "entrar" | "crearCuenta" | "irPanel";

/** Spec 013, R2: los enlaces de la cabecera pública, con o sin sesión. */
export function enlacesCabecera(conSesion: boolean): EnlacePublico[] {
  return conSesion ? ["precios", "irPanel"] : ["precios", "entrar", "crearCuenta"];
}
