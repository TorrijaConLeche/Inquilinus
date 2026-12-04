"use client";
import type { Inquilino, TipoDocumento } from "@inquilinus/contracts";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { casillasInquilino } from "../../../../lib/detalle-inmueble";
import { formatoEuros } from "../../../../lib/dinero";
import { PanelDocumento, PanelFianza } from "./DocumentosInquilino";
import { EnlaceInquilino } from "./EnlaceInquilino";
import estilos from "./ficha.module.css";

type Casilla = "contrato" | "fianza" | "justificante" | "enlace";

/**
 * Las cuatro casillas de estado de la ficha de un inquilino (spec 007, R16c): contrato,
 * fianza, justificante y enlace. Al tocar una se abre su panel; solo una a la vez. Los
 * paneles cerrados siguen montados para no perder, por ejemplo, un enlace recién generado.
 */
export function CasillasInquilino({
  inmuebleId,
  nombreInmueble,
  inquilino,
}: {
  inmuebleId: string;
  nombreInmueble: string;
  inquilino: Inquilino;
}) {
  const t = useTranslations("Detalle");
  const idioma = useLocale();
  const id = useId();
  const [abierta, setAbierta] = useState<Casilla | null>(null);
  const estado = casillasInquilino(inquilino);
  const base = `/inmuebles/${inmuebleId}/inquilinos/${inquilino.id}`;
  const documento = (tipo: TipoDocumento) => inquilino.documentos.find((d) => d.tipo === tipo) ?? null;

  const casillas: { clave: Casilla; nombre: string; valor: string | null; aviso?: boolean }[] = [
    { clave: "contrato", nombre: t("casillaContrato"), valor: estado.contrato ? t("subido") : null },
    {
      clave: "fianza",
      nombre: t("fianza"),
      valor: estado.fianza && (estado.fianza.devuelta ? t("fianzaDevuelta") : formatoEuros(estado.fianza.importe, idioma)),
    },
    { clave: "justificante", nombre: t("casillaJustificante"), valor: estado.justificante ? t("subido") : null },
    {
      clave: "enlace",
      nombre: t("casillaEnlace"),
      valor: estado.enlace === "activo" ? t("enlaceActivo") : estado.enlace === "caducado" ? t("enlaceCaducado") : null,
      aviso: estado.enlace === "caducado",
    },
  ];

  const panel = (clave: Casilla) => ({ id: `${id}-${clave}`, className: estilos.panel, hidden: abierta !== clave });

  return (
    <div className={estilos.casillas}>
      <div className={estilos.filaCasillas} role="group" aria-label={t("casillas")}>
        {casillas.map((c) => (
          <button
            key={c.clave}
            type="button"
            className={estilos.casilla}
            data-estado={c.valor === null ? "falta" : c.aviso ? "aviso" : "hecho"}
            aria-expanded={abierta === c.clave}
            aria-controls={`${id}-${c.clave}`}
            onClick={() => setAbierta(abierta === c.clave ? null : c.clave)}
          >
            <span className={estilos.marca} aria-hidden="true" />
            <span className={estilos.textoCasilla}>
              <span className={estilos.nombreCasilla}>{c.nombre}</span>
              <span className={estilos.valorCasilla}>{c.valor ?? t("falta")}</span>
            </span>
          </button>
        ))}
      </div>
      <div {...panel("contrato")}>
        <PanelDocumento base={base} tipo="contrato" documento={documento("contrato")} />
      </div>
      <div {...panel("fianza")}>
        <PanelFianza base={base} fianza={inquilino.fianza} />
      </div>
      <div {...panel("justificante")}>
        <PanelDocumento base={base} tipo="justificante_fianza" documento={documento("justificante_fianza")} />
      </div>
      <div {...panel("enlace")}>
        <EnlaceInquilino inmuebleId={inmuebleId} nombreInmueble={nombreInmueble} inquilino={inquilino} />
      </div>
    </div>
  );
}
