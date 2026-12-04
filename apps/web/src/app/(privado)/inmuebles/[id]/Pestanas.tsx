"use client";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PESTANAS_INMUEBLE, pestanaActiva, type PestanaInmueble } from "../../../../lib/detalle-inmueble";
import estilos from "./pestanas.module.css";

type Sobra = "ninguno" | "izquierda" | "derecha" | "ambos";

/**
 * Spec 007, R15 y R15b: las pestañas del inmueble, cada una con su dirección. La activa
 * lleva debajo las tres franjas del logo y siempre queda a la vista; si la fila no cabe,
 * el borde que se puede deslizar se desvanece. Facturas y Cobros avisan de lo pendiente.
 */
export function Pestanas({ inmuebleId, avisos }: { inmuebleId: string; avisos: { facturas: number; cobros: number } }) {
  const t = useTranslations("Pestanas");
  const activa = pestanaActiva(usePathname(), inmuebleId);
  const fila = useRef<HTMLElement>(null);
  const [sobra, setSobra] = useState<Sobra>("ninguno");
  const primeraVez = useRef(true);

  // Qué bordes de la fila esconden pestañas, para desvanecerlos.
  useEffect(() => {
    const nav = fila.current;
    if (!nav) return;
    const medir = () => {
      const izquierda = nav.scrollLeft > 1;
      const derecha = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1;
      setSobra(izquierda && derecha ? "ambos" : izquierda ? "izquierda" : derecha ? "derecha" : "ninguno");
    };
    medir();
    nav.addEventListener("scroll", medir, { passive: true });
    const observador = new ResizeObserver(medir);
    observador.observe(nav);
    return () => {
      nav.removeEventListener("scroll", medir);
      observador.disconnect();
    };
  }, []);

  // La pestaña activa, siempre a la vista (en móvil puede quedar fuera).
  useEffect(() => {
    const nav = fila.current;
    const enlace = nav?.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!nav || !enlace) return;
    const margen = 40;
    // Posición del enlace dentro de la fila, sea cual sea el desplazamiento actual.
    const izquierda = enlace.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
    const fuera = izquierda < nav.scrollLeft + margen || izquierda + enlace.offsetWidth > nav.scrollLeft + nav.clientWidth - margen;
    // Al cargar, salta sin animación; después, suave salvo que se pida menos movimiento.
    const suave = !primeraVez.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    primeraVez.current = false;
    if (fuera) nav.scrollTo({ left: Math.max(0, izquierda - margen), behavior: suave ? "smooth" : "auto" });
  }, [activa]);

  const aviso = (clave: PestanaInmueble) =>
    clave === "facturas" && avisos.facturas > 0
      ? { n: avisos.facturas, texto: t("avisoFacturas", { n: avisos.facturas }) }
      : clave === "cobros" && avisos.cobros > 0
        ? { n: avisos.cobros, texto: t("avisoCobros", { n: avisos.cobros }) }
        : null;

  return (
    <nav ref={fila} className={estilos.pestanas} data-sobra={sobra} aria-label={t("navegacion")}>
      <ul>
        {PESTANAS_INMUEBLE.map((p) => {
          const pendiente = aviso(p.clave);
          return (
            <li key={p.clave}>
              <Link href={`/inmuebles/${inmuebleId}${p.ruta}`} aria-current={p.clave === activa ? "page" : undefined}>
                {t(p.clave)}
                {pendiente && (
                  <>
                    <span className={estilos.aviso} aria-hidden="true">
                      {pendiente.n}
                    </span>
                    <span className="sr-only"> {pendiente.texto}</span>
                  </>
                )}
                {p.clave === activa && (
                  <span className={estilos.franjas} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
