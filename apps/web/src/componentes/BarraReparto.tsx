import type { ReactNode } from "react";
import estilos from "./barra-reparto.module.css";

const CLASES = [estilos.tramo1, estilos.tramo2, estilos.tramo3] as const;

/** El tramo de una parte: 0, 1 o 2 (reparto-1, -2 y -3), o null si no se ve. */
export type Tramo = 0 | 1 | 2 | null;

/**
 * El color de cada parte en la barra de reparto (docs/estilo.md, «Barra de reparto»):
 * reparto-1, -2 y -3 en ciclo sobre las partes con importe, en su orden, así dos tramos
 * vecinos nunca comparten color. Las partes de 0 € no tienen tramo.
 */
export function tramosReparto(importes: number[]): Tramo[] {
  let n = 0;
  return importes.map((importe) => (importe > 0 ? ((n++ % 3) as 0 | 1 | 2) : null));
}

/**
 * La barra de reparto de una factura: un tramo por parte, del ancho proporcional a su
 * importe (en céntimos), y al final lo sin ocupar. Es un apoyo visual: los importes van
 * siempre en texto en la lista de debajo, así que queda oculta para lectores de pantalla.
 * En el enlace del inquilino, nunca con las partes de los demás: allí solo sus tramos de días
 * (spec 004, R7). `fina`, la del panel (spec 009, R2) y la del enlace, donde acompaña a la
 * lista y no es protagonista.
 */
export function BarraReparto({ partes, sinOcupar, fina = false }: { partes: number[]; sinOcupar: number; fina?: boolean }) {
  const tramos = tramosReparto(partes);
  if (tramos.every((t) => t === null) && sinOcupar <= 0) return null;
  return (
    <div className={fina ? `${estilos.barra} ${estilos.fina}` : estilos.barra} aria-hidden="true">
      {partes.map((importe, i) => {
        const tramo = tramos[i] ?? null;
        return tramo === null ? null : <span key={i} className={CLASES[tramo]} style={{ flexGrow: importe }} />;
      })}
      {sinOcupar > 0 && <span className={estilos.sinOcupar} style={{ flexGrow: sinOcupar }} />}
    </div>
  );
}

/** El cuadrado con el color del tramo, delante del nombre de cada parte. Decorativo. */
export function MarcaTramo({ tramo }: { tramo: Tramo | "sinOcupar" }) {
  if (tramo === null) return null;
  const color = tramo === "sinOcupar" ? estilos.sinOcupar : CLASES[tramo];
  return <span aria-hidden="true" className={`${estilos.marca} ${color}`} />;
}

/** Una línea con su marca de tramo delante. */
export function ConTramo({ tramo, children }: { tramo: Tramo | "sinOcupar"; children: ReactNode }) {
  return (
    <span className={estilos.conTramo}>
      <MarcaTramo tramo={tramo} />
      {children}
    </span>
  );
}
