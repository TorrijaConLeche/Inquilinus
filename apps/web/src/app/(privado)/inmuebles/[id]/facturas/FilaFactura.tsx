"use client";
import type { Factura, TipoGasto } from "@inquilinus/contracts";
import { useTranslations } from "next-intl";
import formulario from "../../../../../componentes/formulario.module.css";
import propias from "../detalle.module.css";
import { FormularioFactura } from "./FormularioFactura";

/** Una factura de la lista por revisar (spec 003): su PDF, su estado y sus datos (R5). */
export function FilaFactura({ inmuebleId, factura, tiposGasto }: { inmuebleId: string; factura: Factura; tiposGasto: TipoGasto[] }) {
  const t = useTranslations("Facturas");
  return (
    <li className={propias.elemento}>
      <div className={propias.fila}>
        <a
          href={`/api/inmuebles/${inmuebleId}/facturas/${factura.id}/pdf`}
          target="_blank"
          rel="noopener noreferrer"
          className={formulario.enlace}
        >
          {factura.nombreFichero}
        </a>
        <span className={propias.etiquetaColor}>{t(`estados.${factura.estado}`)}</span>
      </div>
      <FormularioFactura inmuebleId={inmuebleId} factura={factura} tiposGasto={tiposGasto} />
    </li>
  );
}
