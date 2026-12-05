import type { VistaInquilino } from "@inquilinus/contracts";
import { describe, expect, it } from "vitest";
import { lineasPagadas, lineasPendientes } from "../src/lib/vista";

const LUZ = "00000000-0000-4000-8000-0000000000a1";
const AGUA = "00000000-0000-4000-8000-0000000000a2";

function cobro(id: string, mes: string, importe: number, pagadoEn: string | null): VistaInquilino["cobros"][number] {
  return { id, mes, renta: importe, recargoVacios: 0, importe, fechaCobro: `${mes}-01`, pagadoEn, vacios: [] };
}

function gasto(
  parteId: string,
  tipoGastoId: string,
  mes: string,
  importe: number,
  pagadoEn: string | null,
  liquidacionId: string | null = null,
): VistaInquilino["gastos"][number] {
  return {
    parteId,
    facturaId: `f-${parteId}`,
    tipoGastoId,
    periodoInicio: "2026-09-01",
    periodoFin: "2026-09-30",
    importeFactura: importe * 3,
    importe,
    dias: 30,
    pagadoEn,
    liquidacionId,
    mes,
    tramos: [],
  };
}

function vista(datos: Partial<VistaInquilino>): VistaInquilino {
  return {
    inquilino: { id: "a", nombre: "A" },
    inmueble: { nombre: "Piso Centro", bloqueado: false },
    permiteDescarga: true,
    pendiente: 0,
    cobros: [],
    gastos: [],
    liquidaciones: [],
    fianza: null,
    timeline: {} as VistaInquilino["timeline"],
    ...datos,
  };
}

const suma = (importes: number[]) => importes.reduce((t, i) => t + i, 0);

describe("vista del inquilino como recibo (spec 004)", () => {
  it("C11: lo pendiente, con lo atrasado primero; lo pagado, aparte", () => {
    // Hoy es el 2026-10-20: el alquiler de septiembre es atrasado; la luz se repartió en octubre.
    const v = vista({
      pendiente: 54000,
      cobros: [cobro("c-sept", "2026-09", 50000, null)],
      gastos: [gasto("luz", LUZ, "2026-10", 4000, null), gasto("agua", AGUA, "2026-10", 1000, "2026-10-12")],
    });

    const pendientes = lineasPendientes(v, "2026-10");
    expect(pendientes.map((l) => [l.clave, l.importe, l.atrasado])).toEqual([
      ["c-c-sept", 50000, true],
      ["g-luz", 4000, false],
    ]);
    expect(suma(pendientes.map((l) => l.importe))).toBe(v.pendiente);

    expect(lineasPagadas(v).map((l) => l.clave)).toEqual(["g-agua"]);
  });

  it("C12: una liquidación a medias es una sola línea con lo que falta", () => {
    const v = vista({
      pendiente: 2000,
      gastos: [gasto("luz", LUZ, "2026-10", 4000, "2026-10-15", "liq"), gasto("agua", AGUA, "2026-10", 2000, null, "liq")],
      liquidaciones: [{ id: "liq", nombre: "Liquidación de octubre", mes: "2026-10", total: 6000, pendiente: 2000, estado: "parcial" }],
    });

    const pendientes = lineasPendientes(v, "2026-10");
    expect(pendientes.map((l) => [l.clave, l.importe])).toEqual([["l-liq", 2000]]);
    expect(suma(pendientes.map((l) => l.importe))).toBe(v.pendiente);
    expect(lineasPagadas(v)).toEqual([]);
  });

  it("una liquidación pagada del todo va en «Ya pagado», con sus gastos dentro", () => {
    const v = vista({
      gastos: [gasto("luz", LUZ, "2026-10", 4000, "2026-10-15", "liq")],
      liquidaciones: [{ id: "liq", nombre: "Liquidación de octubre", mes: "2026-10", total: 4000, pendiente: 0, estado: "pagada" }],
      fianza: { importe: 50000, recibidaEn: "2026-09-01", devueltaEn: null, importeDevuelto: null },
    });

    expect(lineasPendientes(v, "2026-10")).toEqual([]);
    const pagadas = lineasPagadas(v);
    expect(pagadas.map((l) => [l.clave, l.filtro])).toEqual([
      ["l-liq", "liquidaciones"],
      ["fianza", "fianza"],
    ]);
  });
});
