import { COLORES_GASTO, primerColorLibre } from "@inquilinus/contracts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import es from "../messages/es.json";
import { tramosReparto } from "../src/componentes/BarraReparto";

// Spec 006, R7–R9 y docs/estilo.md («Colores de gasto»).
const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const modulo = readFileSync(new URL("../src/componentes/colores.module.css", import.meta.url), "utf8");

/** Los tokens de cada bloque de tema: claro, oscuro del dispositivo y oscuro fijado. */
function bloques(): { claro: Map<string, string>; oscuroDispositivo: Map<string, string>; oscuroFijado: Map<string, string> } {
  const leer = (texto: string) =>
    new Map([...texto.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1]!, m[2]!.toLowerCase()]));
  const claro = css.slice(css.indexOf(":root {"), css.indexOf("@media (prefers-color-scheme: dark)"));
  const oscuroDispositivo = css.slice(css.indexOf("@media (prefers-color-scheme: dark)"), css.indexOf(':root[data-tema="oscuro"]'));
  const resto = css.slice(css.indexOf(':root[data-tema="oscuro"]'));
  const oscuroFijado = resto.slice(0, resto.indexOf("}"));
  return { claro: leer(claro), oscuroDispositivo: leer(oscuroDispositivo), oscuroFijado: leer(oscuroFijado) };
}

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}

const colores = [...COLORES_GASTO.map((c) => `gasto-${c}`), "alquiler"];

describe("paleta de colores de gasto (spec 006, R7)", () => {
  it("cada color y el del alquiler tienen versión clara y oscura, también con el tema fijado", () => {
    for (const [tema, tokens] of Object.entries(bloques())) {
      for (const color of colores) {
        expect(tokens.get(color), `${tema}: --${color}`).toBeDefined();
        expect(tokens.get(`${color}-suave`), `${tema}: --${color}-suave`).toBeDefined();
      }
    }
  });

  it("el oscuro fijado es igual que el oscuro del dispositivo", () => {
    const { oscuroDispositivo, oscuroFijado } = bloques();
    for (const color of colores) {
      expect(oscuroFijado.get(color)).toBe(oscuroDispositivo.get(color));
      expect(oscuroFijado.get(`${color}-suave`)).toBe(oscuroDispositivo.get(`${color}-suave`));
    }
  });

  it("los colores se distinguen entre sí y el del alquiler no es de ningún gasto", () => {
    for (const tokens of Object.values(bloques())) {
      const fuertes = colores.map((c) => tokens.get(c));
      expect(new Set(fuertes).size).toBe(colores.length);
      expect(fuertes).not.toContain(tokens.get("primario"));
    }
  });

  it("contraste: el color con la superficie al menos 3:1 y el texto sobre el suave al menos 4,5:1", () => {
    for (const [tema, tokens] of Object.entries(bloques())) {
      for (const color of colores) {
        expect(contraste(tokens.get(color)!, tokens.get("superficie")!), `${tema}: ${color}`).toBeGreaterThanOrEqual(3);
        expect(contraste(tokens.get("texto")!, tokens.get(`${color}-suave`)!), `${tema}: ${color}-suave`).toBeGreaterThanOrEqual(
          4.5,
        );
      }
    }
  });

  it("cada color tiene su clase y su nombre en es y en (R9: nunca va solo)", () => {
    for (const color of [...COLORES_GASTO, "alquiler"]) expect(modulo).toContain(`.${color} {`);
    for (const color of COLORES_GASTO) {
      expect(es.Detalle.colores[color]).toBeTruthy();
      expect(en.Detalle.colores[color]).toBeTruthy();
    }
  });
});

describe("color por defecto (spec 006, R7)", () => {
  it("C9 · un tipo nuevo recibe el primer color libre, nunca el del alquiler", () => {
    expect(primerColorLibre([])).toBe("ambar");
    expect(primerColorLibre(["ambar", "violeta"])).toBe("azul");
    expect(COLORES_GASTO).not.toContain("alquiler");
    // Con los ocho ocupados vuelve a empezar.
    expect(primerColorLibre([...COLORES_GASTO])).toBe("ambar");
    expect(primerColorLibre([...COLORES_GASTO, "ambar"])).toBe("azul");
  });
});

/** Mezcla dos colores como `color-mix(in srgb, a p%, b)`. */
function mezcla(a: string, b: string, p: number): string {
  return (
    "#" +
    [1, 3, 5]
      .map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (1 - p)))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

describe("identidad Patio (docs/estilo.md, «Contraste comprobado»)", () => {
  /** Cada tema con lo que no redefine tomado del claro (p. ej. `acento`). */
  function temas(): [string, Map<string, string>][] {
    const { claro, oscuroDispositivo, oscuroFijado } = bloques();
    return [
      ["claro", claro],
      ["oscuro del dispositivo", new Map([...claro, ...oscuroDispositivo])],
      ["oscuro fijado", new Map([...claro, ...oscuroFijado])],
    ];
  }
  const bordeFuerte = Number(/--borde-fuerte: color-mix\(in srgb, var\(--texto\) (\d+)%, transparent\)/.exec(css)?.[1]) / 100;

  it("texto, enlaces, botones, avisos y bordes de campos cumplen WCAG AA", () => {
    const pares: [string, string, number][] = [
      ["texto", "fondo", 4.5],
      ["texto", "superficie", 4.5],
      ["texto-suave", "fondo", 4.5],
      ["texto-suave", "superficie", 4.5],
      ["primario", "fondo", 4.5],
      ["primario", "superficie", 4.5],
      ["primario", "primario-suave", 4.5],
      // sobre-primario es superficie.
      ["superficie", "primario", 4.5],
      ["primario-texto", "primario-suave", 4.5],
      ["error", "fondo", 4.5],
      ["error", "superficie", 4.5],
      ["error", "error-suave", 4.5],
      ["entrada", "fondo", 3],
      ["entrada", "superficie", 3],
      // Spec 007, R15b: el número del aviso de las pestañas.
      ["sobre-acento", "acento", 4.5],
    ];
    for (const [tema, tokens] of temas()) {
      for (const [a, b, minimo] of pares) {
        expect(contraste(tokens.get(a)!, tokens.get(b)!), `${tema}: ${a} sobre ${b}`).toBeGreaterThanOrEqual(minimo);
      }
      // Aviso de atraso: texto sobre acento al 30 %.
      const aviso = mezcla(tokens.get("acento")!, tokens.get("superficie")!, 0.3);
      expect(contraste(tokens.get("texto")!, aviso), `${tema}: texto sobre acento al 30 %`).toBeGreaterThanOrEqual(4.5);
      // WCAG 1.4.11: el borde de un campo se distingue al menos 3:1.
      for (const fondo of ["fondo", "superficie"]) {
        const borde = mezcla(tokens.get("texto")!, tokens.get(fondo)!, bordeFuerte);
        expect(contraste(borde, tokens.get(fondo)!), `${tema}: borde-fuerte sobre ${fondo}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("la barra de reparto tiene sus cuatro colores en cada tema, y vecinos distintos en claridad", () => {
    for (const [tema, tokens] of temas()) {
      const [uno, dos, tres] = ["reparto-1", "reparto-2", "reparto-3"].map((c) => tokens.get(c));
      expect(tokens.get("reparto-sin-ocupar"), `${tema}: reparto-sin-ocupar`).toBeDefined();
      for (const [a, b] of [
        [uno, dos],
        [dos, tres],
        [tres, uno],
      ]) {
        expect(contraste(a!, b!), `${tema}: ${a} junto a ${b}`).toBeGreaterThanOrEqual(1.4);
      }
    }
  });

  it("los colores de los tramos van en ciclo sobre las partes con importe: dos vecinos nunca coinciden", () => {
    expect(tramosReparto([3550, 3550, 1900])).toEqual([0, 1, 2]);
    expect(tramosReparto([1000, 0, 500, 300, 200])).toEqual([0, null, 1, 2, 0]);
    expect(tramosReparto([0, 0])).toEqual([null, null]);
    const visibles = tramosReparto([5, 0, 5, 0, 5, 5, 0, 5]).filter((t) => t !== null);
    for (let i = 1; i < visibles.length; i++) expect(visibles[i]).not.toBe(visibles[i - 1]);
  });
});
