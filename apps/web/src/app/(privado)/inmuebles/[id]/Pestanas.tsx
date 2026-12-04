"use client";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PESTANAS_INMUEBLE, pestanaActiva, type PestanaInmueble } from "../../../../lib/detalle-inmueble";
import estilos from "./pestanas.module.css";

/**
 * Spec 007, R15 y R15b: las pestañas del inmueble, cada una con su dirección. La activa
 * lleva debajo las tres franjas del logo; Facturas y Cobros avisan de lo pendiente.
 */
export function Pestanas({ inmuebleId, avisos }: { inmuebleId: string; avisos: { facturas: number; cobros: number } }) {
  const t = useTranslations("Pestanas");
  const activa = pestanaActiva(usePathname(), inmuebleId);
  const aviso = (clave: PestanaInmueble) =>
    clave === "facturas" && avisos.facturas > 0
      ? { n: avisos.facturas, texto: t("avisoFacturas", { n: avisos.facturas }) }
      : clave === "cobros" && avisos.cobros > 0
        ? { n: avisos.cobros, texto: t("avisoCobros", { n: avisos.cobros }) }
        : null;

  return (
    <nav className={estilos.pestanas} aria-label={t("navegacion")}>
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
