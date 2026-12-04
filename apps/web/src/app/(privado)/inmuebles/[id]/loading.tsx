import { getTranslations } from "next-intl/server";
import estilos from "./pestanas.module.css";

/**
 * Spec 007, R15: mientras llega una pestaña, la cabecera y las pestañas se quedan (la nueva ya
 * marcada) y debajo se ve un bloque en reposo, para que el cambio responda al momento.
 */
export default async function CargandoPestana() {
  const t = await getTranslations("Pestanas");
  return (
    <div className={estilos.cargando} role="status" aria-live="polite">
      <span className="sr-only">{t("cargando")}</span>
      <span className={estilos.bloqueCarga} aria-hidden="true" />
      <span className={estilos.bloqueCarga} aria-hidden="true" />
    </div>
  );
}
