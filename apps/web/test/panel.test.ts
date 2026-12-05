import { describe, expect, it } from "vitest";
import { atrasadoDelPanel, mesDeConcepto } from "../src/lib/panel";

describe("spec 009: panel principal", () => {
  it("C12 — hoja de cobro: lo atrasado y el mes abreviado de cada concepto", () => {
    // Hoy, 2026-10-20. A: alquiler de septiembre (atrasado) y de octubre; B: luz de octubre.
    const panel = {
      pendientes: [
        {
          inquilinos: [
            { conceptos: [{ importe: 50000, atrasado: true }, { importe: 50000, atrasado: false }] },
            { conceptos: [{ importe: 3000, atrasado: false }] },
          ],
        },
      ],
    };
    expect(atrasadoDelPanel(panel)).toBe(50000);
    expect(atrasadoDelPanel({ pendientes: [] })).toBe(0);
    expect(mesDeConcepto("2026-09", "2026-10", "es")).toBe("sept");
    expect(mesDeConcepto("2025-09", "2026-10", "es")).toBe("sept 2025");
    expect(mesDeConcepto("2026-09", "2026-10", "en")).toBe("Sept");
  });
});
