import type { EstadoPlan } from "@inquilinus/contracts";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Aviso } from "../../../componentes/Aviso";
import formulario from "../../../componentes/formulario.module.css";
import { Planes } from "../../../componentes/Planes";
import { usoDelPlan } from "../../../lib/ajustes";
import { formatoFecha } from "../../../lib/fechas";
import estilos from "../privado.module.css";
import propias from "./ajustes.module.css";

/**
 * Spec 010: el plan de la cuenta, la cortesía (R15c), lo usado con sus medidores (R16e)
 * y los tres planes, plegados. Lleva `id="plan"`: el aviso del panel enlaza aquí.
 */
export async function TuPlan({ estado }: { estado: EstadoPlan }) {
  const t = await getTranslations("Plan");
  const tp = await getTranslations("Panel");
  const idioma = await getLocale();
  const { cortesia, limites, lecturasIa, inmuebles } = estado;
  return (
    <div id="plan" className={propias.bloque}>
      <div className={propias.cabeceraBloque}>
        <h3 className={propias.tituloBloque}>{t("titulo")}</h3>
        <span className={propias.etiqueta}>{cortesia ? t("cortesiaEtiqueta") : t(`nombres.${estado.plan}`)}</span>
      </div>
      {cortesia && (
        <p className={estilos.suave}>
          {cortesia.hasta ? t("cortesiaHasta", { fecha: formatoFecha(cortesia.hasta, idioma) }) : t("cortesiaSinFin")}
        </p>
      )}
      {cortesia?.avisarFin && cortesia.hasta && (
        <Aviso tipo="info">{tp("avisoFinCortesia", { fecha: formatoFecha(cortesia.hasta, idioma) })}</Aviso>
      )}
      {[
        { etiqueta: t("medidorInmuebles"), ...usoDelPlan(inmuebles.activos.length, limites.inmuebles) },
        { etiqueta: t("medidorLecturas"), ...usoDelPlan(lecturasIa.usadas, limites.facturasIaAlMes) },
      ].map((m) => (
        <Medidor key={m.etiqueta} etiqueta={m.etiqueta} uso={t("uso", { usadas: m.usadas, limite: m.limite })} porcentaje={m.porcentaje} lleno={m.lleno} />
      ))}
      {inmuebles.bloqueados.length > 0 && <p className={estilos.suave}>{t("bloqueados", { n: inmuebles.bloqueados.length })}</p>}
      {estado.puedeElegir && (
        <div>
          <Link href="/inmuebles/elegir" className={formulario.botonSecundario}>
            {t("elegir")}
          </Link>
        </div>
      )}
      {/* R16e: la tabla de los planes, plegada. */}
      <details className={propias.planes}>
        <summary>{t("verPlanes")}</summary>
        <Planes actual={estado.plan} />
        {/* Spec 010, R16d */}
        <p>
          <Link href="/precios" className={formulario.enlace}>
            {t("verPrecios")}
          </Link>
        </p>
      </details>
    </div>
  );
}

/** Lo usado en texto y en una barra; la barra es solo un apoyo visual. */
function Medidor({ etiqueta, uso, porcentaje, lleno }: { etiqueta: string; uso: string; porcentaje: number; lleno: boolean }) {
  return (
    <div className={propias.medidor}>
      <div className={propias.filaMedidor}>
        <span>{etiqueta}</span>
        <span className={propias.uso}>{uso}</span>
      </div>
      <span className={propias.barraMedidor} data-lleno={lleno ? "" : undefined} aria-hidden="true">
        <span style={{ width: `${porcentaje}%` }} />
      </span>
    </div>
  );
}
