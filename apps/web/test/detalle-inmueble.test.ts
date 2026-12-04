import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import es from "../messages/es.json";
import { partesPagadas, PESTANAS_INMUEBLE, pestanaActiva, resumenMes, vistaFacturas } from "../src/lib/detalle-inmueble";

const rellenar = (texto: string, valores: Record<string, number | string>) =>
  texto.replace(/\{(\w+)\}/g, (_, clave: string) => String(valores[clave]));

describe("spec 007: detalle del inmueble en pestañas", () => {
  it("C22 — seis pestañas en orden, con dirección y nombre en es y en; Facturas e histórico", () => {
    expect(PESTANAS_INMUEBLE.map((p) => p.clave)).toEqual(["resumen", "cobros", "facturas", "inquilinos", "gastos", "ajustes"]);
    expect(PESTANAS_INMUEBLE.map((p) => p.ruta)).toEqual(["", "/cobros", "/facturas", "/inquilinos", "/gastos", "/ajustes"]);
    for (const { clave } of PESTANAS_INMUEBLE) {
      expect(es.Pestanas[clave]).toBeTruthy();
      expect(en.Pestanas[clave]).toBeTruthy();
    }
    expect(pestanaActiva("/inmuebles/i1/facturas", "i1")).toBe("facturas");
    expect(pestanaActiva("/inmuebles/i1/historico", "i1")).toBe("resumen");
    expect(pestanaActiva("/inmuebles/i1", "i1")).toBe("resumen");
    expect(pestanaActiva("/inmuebles/i1/facturas/f1", "i1")).toBe("facturas");
  });

  it("C23 — vista inicial de Facturas", () => {
    expect(vistaFacturas(undefined, 2)).toBe("revisar");
    expect(vistaFacturas(undefined, 0)).toBe("liquidaciones");
    expect(vistaFacturas("todas", 0)).toBe("todas");
    expect(vistaFacturas("otra", 0)).toBe("liquidaciones");
  });

  it("C24 — resumen de una factura plegada: «1 de 3 pagadas»", () => {
    const partes = [
      { importe: 3550, pagadoEn: "2026-11-02" },
      { importe: 3550, pagadoEn: null },
      { importe: 1900, pagadoEn: null },
    ];
    const resumen = partesPagadas(partes);
    expect(resumen).toEqual({ pagadas: 1, total: 3 });
    expect(rellenar(es.Facturas.partesPagadas, resumen)).toBe("1 de 3 pagadas");
    expect(rellenar(en.Facturas.partesPagadas, resumen)).toBe("1 of 3 paid");
  });
});

describe("spec 009: cobros del mes plegados por inquilino", () => {
  it("C11 — fila plegada de un inquilino: total y lo que falta", () => {
    expect(resumenMes([{ importe: 3000, pagadoEn: null }])).toEqual({ total: 3000, pendiente: 3000 });
    expect(resumenMes([{ importe: 50000, pagadoEn: "2026-10-01" }])).toEqual({ total: 50000, pendiente: 0 });
  });
});
