import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Aviso } from "../componentes/Aviso";
import { BarraReparto, ConTramo, tramosReparto } from "../componentes/BarraReparto";
import { CabeceraPublica, PiePublico } from "../componentes/CabeceraPublica";
import formulario from "../componentes/formulario.module.css";
import { formatoEuros } from "../lib/dinero";
import { formatoDiaMes } from "../lib/fechas";
import { facturaDeEjemplo } from "../lib/portada";
import { usuarioActual } from "../servidor/api";
import estilos from "./page.module.css";

export async function generateMetadata() {
  const t = await getTranslations("Inicio");
  return { description: t("explicacion") };
}

const PUNTOS = ["cobros", "enlace", "ue"] as const;

/** Spec 013: la portada. Lo que hace distinto Inquilinus, con una factura repartida de ejemplo. */
export default async function Inicio({ searchParams }: { searchParams: Promise<{ cuenta?: string }> }) {
  const t = await getTranslations("Inicio");
  const idioma = await getLocale();
  const usuario = await usuarioActual();
  const { cuenta } = await searchParams;
  const factura = facturaDeEjemplo();
  const tramos = tramosReparto(factura.partes.map((p) => p.importe));
  const euros = (centimos: number) => formatoEuros(centimos, idioma);

  return (
    <>
      <CabeceraPublica />
      <main className={estilos.portada}>
        {/* R7 */}
        {cuenta === "borrada" && !usuario && <Aviso tipo="exito">{t("cuentaBorrada")}</Aviso>}

        <section className={estilos.heroe} aria-labelledby="titular">
          <div className={estilos.texto}>
            <h1 id="titular" className={estilos.titular}>
              {t("titular")}
            </h1>
            {/* R3: la barra corta del eslogan (docs/estilo.md, «Eslogan»), solo decorativa. */}
            <span className={estilos.barraEslogan} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <p className={estilos.explicacion}>{t("explicacion")}</p>
            {/* R3 */}
            <div className={estilos.acciones}>
              <Link href={usuario ? "/panel" : "/registro"} className={formulario.boton}>
                {usuario ? t("irPanel") : t("empezarGratis")}
              </Link>
              {/* Spec 010, R16d */}
              <Link href="/precios" className={formulario.botonSecundario}>
                {t("verPrecios")}
              </Link>
            </div>
          </div>

          {/* R4: el reparto lo calcula la misma función que la app. */}
          <figure className={estilos.ejemplo}>
            <span className={estilos.etiquetaEjemplo}>{t("ejemploTitulo")}</span>
            <div className={estilos.cabeceraFactura}>
              <span>
                <strong>{t("luz")}</strong>{" "}
                <span className={estilos.suave}>
                  {t("periodo", { inicio: formatoDiaMes(factura.inicio, idioma), fin: formatoDiaMes(factura.fin, idioma) })}
                </span>
              </span>
              <strong className={estilos.importe}>{euros(factura.importe)}</strong>
            </div>
            <BarraReparto partes={factura.partes.map((p) => p.importe)} sinOcupar={factura.sinOcupar} />
            <ul className={estilos.partes}>
              {factura.partes.map((p, i) => (
                <li key={p.nombre}>
                  <span className={estilos.quien}>
                    <ConTramo tramo={tramos[i] ?? null}>
                      <strong>{p.nombre}</strong>
                    </ConTramo>
                    <span className={estilos.suave}>
                      {t("dias", { n: p.dias })}
                      {p.entrada && <> · {t("entro", { fecha: formatoDiaMes(p.entrada, idioma) })}</>}
                    </span>
                  </span>
                  <span className={estilos.importe}>{euros(p.importe)}</span>
                </li>
              ))}
            </ul>
            <figcaption className={estilos.leyenda}>{t("explicacionEjemplo")}</figcaption>
          </figure>
        </section>

        {/* R5 */}
        <section aria-labelledby="titulo-puntos">
          <h2 id="titulo-puntos" className="sr-only">
            {t("puntosTitulo")}
          </h2>
          <ul className={estilos.puntos}>
            {PUNTOS.map((p) => (
              <li key={p}>{t(`puntos.${p}`)}</li>
            ))}
          </ul>
        </section>
      </main>
      <PiePublico />
    </>
  );
}
