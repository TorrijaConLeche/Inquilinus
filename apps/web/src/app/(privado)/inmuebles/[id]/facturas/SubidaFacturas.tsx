"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import formulario from "../../../../../componentes/formulario.module.css";
import privado from "../../../privado.module.css";
import propias from "../detalle.module.css";
import { SubirFacturas } from "./SubirFacturas";

/**
 * Spec 007, R16: el botón «Subir facturas», arriba de la pestaña, que abre la subida
 * (spec 003). Sin ninguna factura todavía, empieza abierta.
 */
export function SubidaFacturas({ inmuebleId, abierta: inicial }: { inmuebleId: string; abierta: boolean }) {
  const t = useTranslations("Facturas");
  const [abierta, setAbierta] = useState(inicial);

  if (!abierta) {
    return (
      <button type="button" className={formulario.boton} onClick={() => setAbierta(true)}>
        {t("subirTitulo")}
      </button>
    );
  }
  return (
    <section className={privado.seccion} aria-labelledby="titulo-subir">
      <div className={privado.cabeceraPestana}>
        <h2 id="titulo-subir">{t("subirTitulo")}</h2>
        {!inicial && (
          <button type="button" className={formulario.botonEnlace} onClick={() => setAbierta(false)}>
            {t("cerrarSubida")}
          </button>
        )}
      </div>
      <p className={propias.suave}>{t("subirExplicacion")}</p>
      <SubirFacturas inmuebleId={inmuebleId} />
    </section>
  );
}
