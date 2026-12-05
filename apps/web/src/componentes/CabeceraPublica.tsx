import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { enlacesCabecera, type EnlacePublico } from "../lib/portada";
import { usuarioActual } from "../servidor/api";
import { Marca } from "./Marca";
import estilos from "./publico.module.css";

const RUTAS: Record<EnlacePublico, string> = {
  precios: "/precios",
  entrar: "/acceso",
  crearCuenta: "/registro",
  irPanel: "/panel",
};

/** Spec 013, R2: la cabecera de la portada y de la página de precios. */
export async function CabeceraPublica({ actual }: { actual?: EnlacePublico }) {
  const t = await getTranslations("Publico");
  const usuario = await usuarioActual();
  return (
    <header className={estilos.cabecera}>
      <Link href="/" className={estilos.marca}>
        <Marca texto={t("marca")} compacta />
      </Link>
      <nav aria-label={t("navegacion")}>
        <ul className={estilos.enlaces}>
          {enlacesCabecera(Boolean(usuario)).map((enlace) => (
            <li key={enlace}>
              <Link
                href={RUTAS[enlace]}
                aria-current={enlace === actual ? "page" : undefined}
                className={enlace === "crearCuenta" || enlace === "irPanel" ? estilos.destacado : undefined}
              >
                {t(enlace)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

/** Spec 013, R6: el pie de la portada y de la página de precios. */
export async function PiePublico() {
  const t = await getTranslations("Publico");
  return (
    <footer className={estilos.pie}>
      <Link href="/terminos">{t("terminos")}</Link>
      <Link href="/privacidad">{t("privacidad")}</Link>
    </footer>
  );
}
