"use client";
import type { ColorGasto, Factura, Inquilino } from "@inquilinus/contracts";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Aviso } from "../../../../../componentes/Aviso";
import { BarraReparto, ConTramo, tramosReparto } from "../../../../../componentes/BarraReparto";
import { NombreGasto } from "../../../../../componentes/ColorGasto";
import formulario from "../../../../../componentes/formulario.module.css";
import { Plegable } from "../../../../../componentes/Plegable";
import { pedirApi } from "../../../../../lib/api-cliente";
import { partesPagadas } from "../../../../../lib/detalle-inmueble";
import { formatoEuros } from "../../../../../lib/dinero";
import type { ClaveError } from "../../../../../lib/errores";
import { formatoFecha } from "../../../../../lib/fechas";
import cobros from "../cobros/cobros.module.css";
import propias from "../detalle.module.css";
import { FilaParte } from "../FilaParte";
import estilos from "./facturas.module.css";

/**
 * Una factura repartida (spec 001, R10–R14): su reparto por inquilino con el
 * pago de cada parte, lo sin ocupar, recalcular si está desactualizado y deshacer.
 * Es una fila plegable (spec 007, R16b): cerrada, su tipo, periodo, importe y cuántas
 * partes están pagadas; desplegada, la barra de reparto, las partes y las acciones.
 */
export function FacturaRepartida({
  inmuebleId,
  factura,
  tipo,
  color,
  inquilinos,
  liquidacion,
  accionExtra,
  hoy,
}: {
  inmuebleId: string;
  factura: Factura;
  tipo: string;
  /** Spec 006, R8: el color de su tipo de gasto. */
  color: ColorGasto | null;
  inquilinos: Inquilino[];
  /** Spec 011: el nombre de su liquidación, o null si va suelta. */
  liquidacion: string | null;
  /** Dentro de una liquidación: «Quitar» de la liquidación (spec 011, R6). */
  accionExtra?: ReactNode;
  hoy: string;
}) {
  const t = useTranslations("Facturas");
  const te = useTranslations("Errores");
  const idioma = useLocale();
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<ClaveError | null>(null);
  const [confirmando, setConfirmando] = useState<"recalcular" | "deshacer" | null>(null);
  const ruta = `/inmuebles/${inmuebleId}/facturas/${factura.id}`;
  const reparto = factura.reparto!;
  const hayPagos = reparto.partes.some((p) => p.pagadoEn);
  const tramos = tramosReparto(reparto.partes.map((p) => p.importe));
  const nombre = (id: string) => inquilinos.find((q) => q.id === id)?.nombre ?? "—";
  const pagadas = partesPagadas(reparto.partes);

  const accion = async (cual: "recalcular" | "deshacer", confirmar: boolean) => {
    setEnviando(true);
    setError(null);
    const r = await pedirApi(`${ruta}/${cual}`, { cuerpo: confirmar ? { confirmar: true } : {} });
    setEnviando(false);
    if (!r.ok) {
      // R13: con partes pagadas hay que confirmar.
      if (r.error === "confirmacionNecesaria") return setConfirmando(cual);
      return setError(r.error);
    }
    setConfirmando(null);
    router.refresh();
  };

  return (
    <li>
      <Plegable
        id={`factura-${factura.id}`}
        titulo={
          <span className={estilos.tituloFactura}>
            <NombreGasto nombre={tipo} color={color} />
            {factura.periodoInicio && factura.periodoFin && (
              <span className={propias.suave}>
                {t("periodo", { inicio: formatoFecha(factura.periodoInicio, idioma), fin: formatoFecha(factura.periodoFin, idioma) })}
              </span>
            )}
          </span>
        }
        resumen={
          <>
            {liquidacion && <span>{liquidacion}</span>}
            {reparto.desactualizado && <span className={cobros.desactualizado}>{t("repartoDesactualizado")}</span>}
            {/* Spec 003, R9b: una factura de 0 € no tiene partes que cobrar. */}
            {pagadas.total === 0 ? (
              <span className={propias.suave}>{t("nadaQueRepartir")}</span>
            ) : (
              <span className={pagadas.pagadas === pagadas.total ? cobros.pagado : cobros.pendiente}>
                {t("partesPagadas", pagadas)}
              </span>
            )}
            <span className={estilos.importe}>{factura.importeTotal === null ? "—" : formatoEuros(factura.importeTotal, idioma)}</span>
          </>
        }
      >
        {liquidacion && factura.liquidacionId && (
          <a href={`?vista=liquidaciones#liquidacion-${factura.liquidacionId}`} className={formulario.enlace}>
            {t("enLiquidacion", { nombre: liquidacion })}
          </a>
        )}

        {reparto.desactualizado && (
          <Aviso tipo="info">
            <span className={cobros.desactualizado}>{t("repartoDesactualizado")}</span> {t("repartoDesactualizadoExplicacion")}
          </Aviso>
        )}

        <BarraReparto partes={reparto.partes.map((p) => p.importe)} sinOcupar={reparto.sinOcupar.importe} />
        <ul className={cobros.cobros}>
          {reparto.partes.map((p, i) => (
            <FilaParte
              key={p.id}
              inmuebleId={inmuebleId}
              parte={p}
              etiqueta={nombre(p.inquilinoId)}
              tramo={tramos[i] ?? null}
              detalle={t("dias", { n: p.dias })}
              hoy={hoy}
            />
          ))}
        </ul>
        {reparto.sinOcupar.importe > 0 && (
          <span className={propias.suave}>
            <ConTramo tramo="sinOcupar">
              {t("sinOcupar", { importe: formatoEuros(reparto.sinOcupar.importe, idioma), n: reparto.sinOcupar.dias })}
            </ConTramo>
          </span>
        )}

        {error && <Aviso tipo="error">{te(error)}</Aviso>}
        {confirmando ? (
          <div className={propias.confirmacion}>
            <span>{confirmando === "recalcular" ? t("recalcularConPagos") : hayPagos ? t("deshacerConPagos") : t("deshacerSinPagos")}</span>
            <div className={propias.botones}>
              <button type="button" className={formulario.botonSecundario} onClick={() => setConfirmando(null)}>
                {t("cancelar")}
              </button>
              <button
                type="button"
                className={confirmando === "deshacer" ? formulario.botonPeligro : formulario.boton}
                disabled={enviando}
                onClick={() => void accion(confirmando, true)}
              >
                {confirmando === "recalcular" ? t("recalcular") : t("deshacer")}
              </button>
            </div>
          </div>
        ) : (
          <div className={propias.acciones}>
            <a href={`/api${ruta}/pdf`} target="_blank" rel="noopener noreferrer" className={formulario.enlace}>
              {t("verPdf")}
            </a>
            {accionExtra}
            {reparto.desactualizado && (
              <button type="button" className={formulario.botonEnlace} disabled={enviando} onClick={() => void accion("recalcular", false)}>
                {t("recalcular")}
              </button>
            )}
            {/* R14: deshacer siempre pide confirmación; con pagos, avisa de que se pierden. */}
            <button type="button" className={formulario.botonEnlace} onClick={() => setConfirmando("deshacer")}>
              {t("deshacer")}
            </button>
          </div>
        )}
      </Plegable>
    </li>
  );
}
