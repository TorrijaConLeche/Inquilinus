import { esIdioma, IDIOMA_POR_DEFECTO } from "@inquilinus/contracts/idiomas";
import { getLocale, getTranslations } from "next-intl/server";
import { cookies } from "next/headers";
import { COOKIE_TEMA, esTema } from "../../../lib/preferencias";
import { metodoDobleFactorDe, planDe, tieneContrasena, usuarioActual } from "../../../servidor/api";
import estilos from "../privado.module.css";
import propias from "./ajustes.module.css";
import { DobleFactor } from "./DobleFactor";
import { Preferencias } from "./Preferencias";
import { Sesiones } from "./Sesiones";
import { TusDatos } from "./TusDatos";
import { TuPlan } from "./TuPlan";

export async function generateMetadata() {
  const t = await getTranslations("Ajustes");
  return { title: t("titulo") };
}

const GRUPOS = [
  { id: "cuenta", clave: "cuentaYPlan" },
  { id: "preferencias", clave: "preferencias" },
  { id: "seguridad", clave: "seguridad" },
  { id: "datos", clave: "datos" },
] as const;

/** Spec 008, R10b: los ajustes en cuatro grupos, con un índice arriba para saltar a cada uno. */
export default async function Ajustes() {
  const t = await getTranslations("Ajustes");
  const [usuario, conContrasena, locale, almacen] = await Promise.all([
    usuarioActual(),
    tieneContrasena(),
    getLocale(),
    cookies(),
  ]);
  const tema = almacen.get(COOKIE_TEMA)?.value;
  const [plan, metodo] = usuario ? await Promise.all([planDe(usuario), metodoDobleFactorDe(usuario)]) : [null, null];
  const nombre = usuario?.nombre || usuario?.email || "";

  return (
    <>
      <h1 className={estilos.titulo}>{t("titulo")}</h1>

      <nav aria-label={t("indice")} className={propias.indice}>
        <ul>
          {GRUPOS.map((g) => (
            <li key={g.id}>
              <a href={`#${g.id}`}>{t(`grupos.${g.clave}`)}</a>
            </li>
          ))}
        </ul>
      </nav>

      <section id="cuenta" className={propias.grupo} aria-labelledby="grupo-cuenta">
        <h2 id="grupo-cuenta" className={propias.tituloGrupo}>
          {t("grupos.cuentaYPlan")}
        </h2>
        <div className={propias.tarjeta}>
          <div className={propias.identidad}>
            <span className={propias.inicial} aria-hidden="true">
              {nombre.charAt(0).toUpperCase()}
            </span>
            <span className={propias.quien}>
              {usuario?.nombre && <strong>{usuario.nombre}</strong>}
              <span className={usuario?.nombre ? estilos.suave : undefined}>{usuario?.email}</span>
            </span>
          </div>
          {plan && <TuPlan estado={plan} />}
        </div>
      </section>

      <section id="preferencias" className={propias.grupo} aria-labelledby="grupo-preferencias">
        <h2 id="grupo-preferencias" className={propias.tituloGrupo}>
          {t("grupos.preferencias")}
        </h2>
        <Preferencias idioma={esIdioma(locale) ? locale : IDIOMA_POR_DEFECTO} tema={esTema(tema) ? tema : "sistema"} />
      </section>

      <section id="seguridad" className={propias.grupo} aria-labelledby="grupo-seguridad">
        <h2 id="grupo-seguridad" className={propias.tituloGrupo}>
          {t("grupos.seguridad")}
        </h2>
        <div className={propias.tarjeta}>
          <DobleFactor metodo={metodo} conContrasena={conContrasena} />
          <Sesiones />
        </div>
      </section>

      {usuario && (
        <section id="datos" className={propias.grupo} aria-labelledby="grupo-datos">
          <h2 id="grupo-datos" className={propias.tituloGrupo}>
            {t("grupos.datos")}
          </h2>
          <TusDatos email={usuario.email} />
        </section>
      )}
    </>
  );
}
