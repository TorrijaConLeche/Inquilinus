"use client";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PESTANAS_INMUEBLE, pestanaActiva } from "../../../../lib/detalle-inmueble";
import estilos from "./pestanas.module.css";

/** Spec 007, R15: las pestañas del inmueble, cada una con su dirección; la activa, marcada. */
export function Pestanas({ inmuebleId }: { inmuebleId: string }) {
  const t = useTranslations("Pestanas");
  const activa = pestanaActiva(usePathname(), inmuebleId);
  return (
    <nav className={estilos.pestanas} aria-label={t("navegacion")}>
      <ul>
        {PESTANAS_INMUEBLE.map((p) => (
          <li key={p.clave}>
            <Link href={`/inmuebles/${inmuebleId}${p.ruta}`} aria-current={p.clave === activa ? "page" : undefined}>
              {t(p.clave)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
