"use client";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import formulario from "../../../../../componentes/formulario.module.css";
import privado from "../../../privado.module.css";
import propias from "../detalle.module.css";
import estilos from "./facturas.module.css";
import { SubirFacturas } from "./SubirFacturas";

/**
 * Spec 007, R16: el botón «Subir facturas», arriba de la pestaña, que abre la subida
 * (spec 003). Sin ninguna factura todavía, empieza abierta. Cerrada, el botón va en la misma
 * fila que las vistas (`children`); abierta, la subida ocupa su propio bloque debajo.
 */
export function SubidaFacturas({
  inmuebleId,
  abierta: inicial,
  children,
}: {
  inmuebleId: string;
  abierta: boolean;
  children: ReactNode;
}) {
  const t = useTranslations("Facturas");
  const [abierta, setAbierta] = useState(inicial);

  return (
    <>
      <div className={estilos.cabecera}>
        {children}
        {!abierta && (
          <button type="button" className={formulario.boton} onClick={() => setAbierta(true)}>
            {t("subirTitulo")}
          </button>
        )}
      </div>
      {abierta && (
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
      )}
    </>
  );
}
