import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import estilos from "../../../componentes/acceso.module.css";
import { PlantillaAcceso } from "../../../componentes/PlantillaAcceso";
import { claveDeError } from "../../../lib/errores";
import { googleDisponible, usuarioActual } from "../../../servidor/api";
import { FormularioRegistro } from "./FormularioRegistro";

export async function generateMetadata() {
  const t = await getTranslations("Registro");
  return { title: t("titulo") };
}

const PASOS = ["email", "inmueble", "factura"] as const;

export default async function Registro({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await usuarioActual()) redirect("/panel");
  const { error } = await searchParams;
  const t = await getTranslations("Registro");

  // Spec 008, R4b: al lado del formulario, los tres pasos que vienen después.
  const despues = (
    <aside className={estilos.despues} aria-labelledby="titulo-despues">
      <h2 id="titulo-despues" className={estilos.tituloDespues}>
        {t("despuesTitulo")}
      </h2>
      <ol className={estilos.pasos}>
        {PASOS.map((paso) => (
          <li key={paso} className={estilos.paso}>
            <span className={estilos.nombrePaso}>{t(`pasos.${paso}.titulo`)}</span>
            <p className={estilos.textoPaso}>{t(`pasos.${paso}.texto`)}</p>
          </li>
        ))}
      </ol>
    </aside>
  );

  return (
    <PlantillaAcceso titulo={t("titulo")} subtitulo={t("subtitulo")} actual="crearCuenta" lateral={despues}>
      <FormularioRegistro google={googleDisponible} errorInicial={error ? claveDeError(error) : null} />
    </PlantillaAcceso>
  );
}
