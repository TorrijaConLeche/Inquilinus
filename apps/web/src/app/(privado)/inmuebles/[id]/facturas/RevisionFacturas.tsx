"use client";
import type { Factura, TipoGasto } from "@inquilinus/contracts";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState, type KeyboardEvent } from "react";
import formulario from "../../../../../componentes/formulario.module.css";
import { Ventana } from "../../../../../componentes/Ventana";
import { posicion, quedan, siguienteTras } from "../../../../../lib/revision";
import propias from "../detalle.module.css";
import estilos from "./facturas.module.css";
import { FormularioFactura } from "./FormularioFactura";

/** Desde este ancho cabe el PDF al lado de los datos; por debajo, «Ver factura» lo abre entero. */
const CABE_VISTA_PREVIA = "(min-width: 820px)";

function useCabeVistaPrevia(): boolean {
  const [cabe, setCabe] = useState(false);
  useEffect(() => {
    const consulta = window.matchMedia(CABE_VISTA_PREVIA);
    const actualizar = () => setCabe(consulta.matches);
    actualizar();
    consulta.addEventListener("change", actualizar);
    return () => consulta.removeEventListener("change", actualizar);
  }, []);
  return cabe;
}

const ESCRIBIENDO = new Set(["INPUT", "SELECT", "TEXTAREA"]);

/**
 * Spec 003, R13b: revisión una a una en una ventana, con el PDF a la izquierda y sus
 * datos a la derecha. Se abre sola tras subir un lote (`lote`) y con «Revisar una a una»
 * desde la lista. Al confirmar o descartar, la siguiente que queda; «‹» y «›» se mueven
 * entre las que quedan. Sin ninguna, se pasa a Liquidaciones (R13).
 */
export function RevisionFacturas({
  inmuebleId,
  facturas,
  tiposGasto,
  lote,
}: {
  inmuebleId: string;
  /** Las que están por revisar, en el orden de la lista. */
  facturas: Factura[];
  tiposGasto: TipoGasto[];
  /** El lote recién subido: la ventana se abre con sus facturas. */
  lote: string | null;
}) {
  const t = useTranslations("Facturas");
  const router = useRouter();
  const base = `/inmuebles/${inmuebleId}/facturas`;
  const [orden, setOrden] = useState<string[] | null>(null);
  const [actual, setActual] = useState<string | null>(null);
  // Las confirmadas o descartadas aquí, hasta que la página recargada deje de traerlas.
  const [hechas, setHechas] = useState<ReadonlySet<string>>(new Set());
  const cabeVistaPrevia = useCabeVistaPrevia();

  // Un lote nuevo en la URL (al cargar o tras subir, que navega sin desmontar) abre la
  // ventana con sus facturas. Se ajusta al pintar, sin efecto, para no mostrarla un instante cerrada.
  const [loteVisto, setLoteVisto] = useState<string | null>(null);
  if (lote !== loteVisto) {
    const delLote = lote ? facturas.filter((f) => f.lote === lote).map((f) => f.id) : [];
    if (!lote || delLote.length > 0) {
      setLoteVisto(lote);
      if (delLote.length > 0) {
        setHechas(new Set());
        setOrden(delLote);
        setActual(delLote[0]!);
      }
    }
  }

  const pendientes = new Set(facturas.map((f) => f.id).filter((id) => !hechas.has(id)));
  // Si la actual ya no está por revisar (por ejemplo, confirmada en otra pestaña), la primera que quede.
  const visible = orden ? (actual && pendientes.has(actual) ? actual : (quedan(orden, pendientes)[0] ?? null)) : null;
  const factura = facturas.find((f) => f.id === visible);

  const cerrar = () => {
    setOrden(null);
    setActual(null);
    // Que recargar la página no la vuelva a abrir.
    if (lote) router.replace(`${base}?vista=revisar`, { scroll: false });
  };

  // Abierta y sin nada de la ventana por revisar: se cierra. Si el inmueble aún tiene otras
  // por revisar, se queda en la lista; si no, se pasa a Liquidaciones (R13).
  const quedanOtras = pendientes.size > 0;
  useEffect(() => {
    if (orden && visible === null) {
      setOrden(null);
      setActual(null);
      router.push(quedanOtras ? `${base}?vista=revisar` : `${base}?vista=liquidaciones`, { scroll: false });
    }
  }, [orden, visible, quedanOtras, router, base]);

  const abrir = () => {
    const ids = facturas.map((f) => f.id);
    setHechas(new Set());
    setOrden(ids);
    setActual(ids[0] ?? null);
  };

  const alTerminar = (id: string) => {
    const nuevas = new Set(hechas).add(id);
    setHechas(nuevas);
    const quedanAhora = new Set([...pendientes].filter((p) => p !== id));
    setActual(orden ? siguienteTras(orden, quedanAhora, id) : null);
  };

  const pos = orden && visible ? posicion(orden, pendientes, visible) : null;

  const alTeclear = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (!pos || ESCRIBIENDO.has((e.target as HTMLElement).tagName)) return;
    const destino = e.key === "ArrowLeft" ? pos.anterior : e.key === "ArrowRight" ? pos.siguiente : null;
    if (destino) {
      e.preventDefault();
      setActual(destino);
    }
  };

  const pdf = factura ? `/api${base}/${factura.id}/pdf` : "";

  return (
    <>
      <div>
        <button type="button" className={formulario.botonSecundario} onClick={abrir}>
          {t("revisarUnaAUna")}
        </button>
      </div>

      {orden && factura && pos && (
        <Ventana ancha titulo={t("revisionTitulo")} alCerrar={cerrar} alTeclear={alTeclear}>
          <div className={estilos.revision}>
            {cabeVistaPrevia && (
              <iframe key={factura.id} className={estilos.vistaPrevia} src={pdf} title={t("vistaPreviaDe", { nombre: factura.nombreFichero })} />
            )}
            <div className={estilos.datosRevision}>
              <div className={propias.fila}>
                <strong className={estilos.nombreFichero}>{factura.nombreFichero}</strong>
                <span className={propias.etiquetaColor}>{t(`estados.${factura.estado}`)}</span>
              </div>
              <div>
                <a
                  href={pdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cabeVistaPrevia ? formulario.enlace : formulario.botonSecundario}
                >
                  {cabeVistaPrevia ? t("abrirPdf") : t("verFactura")}
                </a>
              </div>
              <FormularioFactura key={factura.id} inmuebleId={inmuebleId} factura={factura} tiposGasto={tiposGasto} alTerminar={alTerminar} />
            </div>
          </div>

          <nav className={estilos.pasos} aria-label={t("revisionPasos")}>
            <button
              type="button"
              className={`${formulario.botonSecundario} ${estilos.flecha}`}
              disabled={!pos.anterior}
              onClick={() => pos.anterior && setActual(pos.anterior)}
              aria-label={t("anterior")}
            >
              ‹
            </button>
            <span aria-live="polite">{t("posicion", { numero: pos.numero, total: pos.total })}</span>
            <button
              type="button"
              className={`${formulario.botonSecundario} ${estilos.flecha}`}
              disabled={!pos.siguiente}
              onClick={() => pos.siguiente && setActual(pos.siguiente)}
              aria-label={t("siguiente")}
            >
              ›
            </button>
          </nav>
        </Ventana>
      )}
    </>
  );
}
