"use client";
import { useEffect, useId, useRef, useState } from "react";
import estilos from "./menu-acciones.module.css";

export type ElementoMenu = { texto: string; alElegir: () => void; peligro?: boolean };

/**
 * Botón «⋯» que despliega una lista de acciones (spec 007, R16c). Se cierra al elegir,
 * con Escape (el foco vuelve al botón) o tocando fuera.
 */
export function MenuAcciones({ etiqueta, elementos }: { etiqueta: string; elementos: ElementoMenu[] }) {
  const [abierto, setAbierto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!abierto) return;
    raiz.current?.querySelector<HTMLButtonElement>("ul button")?.focus();
    const fuera = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      boton.current?.focus();
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <div ref={raiz} className={estilos.menu}>
      <button
        ref={boton}
        type="button"
        className={estilos.disparador}
        aria-expanded={abierto}
        aria-controls={id}
        aria-label={etiqueta}
        title={etiqueta}
        onClick={() => setAbierto(!abierto)}
      >
        <span aria-hidden="true">⋯</span>
      </button>
      <ul id={id} className={estilos.lista} hidden={!abierto}>
        {elementos.map((e) => (
          <li key={e.texto}>
            <button
              type="button"
              className={e.peligro ? estilos.peligro : estilos.opcion}
              onClick={() => {
                setAbierto(false);
                e.alElegir();
              }}
            >
              {e.texto}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
