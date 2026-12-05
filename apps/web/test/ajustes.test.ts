import { describe, expect, it } from "vitest";
import { usoDelPlan } from "../src/lib/ajustes";

describe("spec 010: «Tu plan» en los ajustes", () => {
  it("C28 — medidores del plan: lo usado, su porcentaje y si está lleno", () => {
    expect(usoDelPlan(1, 1)).toEqual({ usadas: 1, limite: 1, porcentaje: 100, lleno: true });
    expect(usoDelPlan(2, 5)).toEqual({ usadas: 2, limite: 5, porcentaje: 40, lleno: false });
    expect(usoDelPlan(7, 5)).toEqual({ usadas: 5, limite: 5, porcentaje: 100, lleno: true });
    expect(usoDelPlan(0, 5).porcentaje).toBe(0);
  });
});
