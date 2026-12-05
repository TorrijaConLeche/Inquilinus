// Spec 003, R13b: revisión una a una de las facturas de un lote.
import { describe, expect, it } from "vitest";
import { posicion, quedan, siguienteTras } from "../src/lib/revision";

const LOTE = ["A", "B", "C", "D", "E"];
const sin = (...hechas: string[]) => new Set(LOTE.filter((id) => !hechas.includes(id)));

describe("Spec 003 · Revisión una a una (R13b)", () => {
  it("C28 · tras confirmar se pasa a la siguiente que queda; tras la última, a la primera", () => {
    expect(siguienteTras(LOTE, sin("A"), "A")).toBe("B");
    // B se salta con «›» (sigue pendiente) y se confirma C: toca D.
    expect(posicion(LOTE, sin("A"), "B").siguiente).toBe("C");
    expect(siguienteTras(LOTE, sin("A", "C"), "C")).toBe("D");
    // Se confirma E, la última: vuelve a la primera que queda, B.
    expect(siguienteTras(LOTE, sin("A", "C", "E"), "E")).toBe("B");
    expect(siguienteTras(LOTE, sin("A", "C", "E", "B"), "B")).toBe("D");
    expect(siguienteTras(LOTE, sin("A", "B", "C", "D", "E"), "D")).toBeNull();
  });

  it("C29 · las flechas recorren solo las que quedan", () => {
    const pendientes = sin("B", "D");
    expect(quedan(LOTE, pendientes)).toEqual(["A", "C", "E"]);
    expect(posicion(LOTE, pendientes, "A")).toEqual({ numero: 1, total: 3, anterior: null, siguiente: "C" });
    expect(posicion(LOTE, pendientes, "C")).toEqual({ numero: 2, total: 3, anterior: "A", siguiente: "E" });
    expect(posicion(LOTE, pendientes, "E")).toEqual({ numero: 3, total: 3, anterior: "C", siguiente: null });
  });
});
