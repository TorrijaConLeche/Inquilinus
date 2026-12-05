import { describe, expect, it } from "vitest";
import { enlacesCabecera, facturaDeEjemplo } from "../src/lib/portada";

describe("spec 013: portada", () => {
  it("C1 — factura de ejemplo: el reparto por días de la luz de septiembre", () => {
    const factura = facturaDeEjemplo();
    expect(factura.partes).toEqual([
      { nombre: "Ana", dias: 30, importe: 3500, entrada: null },
      { nombre: "Bruno", dias: 30, importe: 3500, entrada: null },
      { nombre: "Carla", dias: 20, importe: 2000, entrada: "2026-09-11" },
    ]);
    expect(factura.sinOcupar).toBe(0);
    expect(factura.partes.reduce((s, p) => s + p.importe, 0)).toBe(9000);
  });

  it("C2 — cabecera pública sin sesión y con sesión", () => {
    expect(enlacesCabecera(false)).toEqual(["precios", "entrar", "crearCuenta"]);
    expect(enlacesCabecera(true)).toEqual(["precios", "irPanel"]);
  });
});
