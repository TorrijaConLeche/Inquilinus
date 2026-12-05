"use client";
import type { EnlaceGenerado, Inquilino } from "@inquilinus/contracts";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Aviso } from "../../../../componentes/Aviso";
import formulario from "../../../../componentes/formulario.module.css";
import { pedirApi } from "../../../../lib/api-cliente";
import type { ClaveError } from "../../../../lib/errores";
import { formatoFecha } from "../../../../lib/fechas";
import propias from "./detalle.module.css";

/**
 * El enlace del inquilino (spec 004, R1–R3b). Como solo se guarda su hash, se
 * copia o se envía por WhatsApp al generarlo o regenerarlo (R2c); después se
 * ve que existe, hasta cuándo funciona y si permite descargar las facturas.
 * Es el panel de la casilla «Enlace» de la ficha del inquilino (spec 007, R16c). Siempre
 * lleva «Ver como lo ve», su vista dentro de la sesión, sin enlace (R2f).
 */
export function EnlaceInquilino({ inmuebleId, nombreInmueble, inquilino }: { inmuebleId: string; nombreInmueble: string; inquilino: Inquilino }) {
  const t = useTranslations("Enlace");
  const te = useTranslations("Errores");
  const idioma = useLocale();
  const router = useRouter();
  const ruta = `/inmuebles/${inmuebleId}/inquilinos/${inquilino.id}/enlace`;
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<ClaveError | null>(null);
  // R2c: el enlace recién generado; al recargar la página ya no se puede volver a ver.
  const [nuevo, setNuevo] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [confirmando, setConfirmando] = useState<"regenerar" | "revocar" | null>(null);
  const enlace = inquilino.enlace;
  // La casilla cambia al momento; si falla, vuelve a lo guardado.
  const [descarga, setDescarga] = useState(enlace?.permiteDescarga ?? true);
  useEffect(() => setDescarga(enlace?.permiteDescarga ?? true), [enlace?.permiteDescarga]);

  const pedir = async (camino: string, opciones: { metodo?: string; cuerpo?: unknown }) => {
    setEnviando(true);
    setError(null);
    const r = await pedirApi<EnlaceGenerado>(camino, opciones);
    setEnviando(false);
    if (!r.ok) {
      setError(r.error);
      return null;
    }
    setConfirmando(null);
    router.refresh();
    return r.datos;
  };

  const generar = async (regenerar: boolean) => {
    const datos = await pedir(regenerar ? `${ruta}/regenerar` : ruta, { cuerpo: {} });
    if (datos) {
      setCopiado(false);
      setNuevo(`${window.location.origin}/i/${datos.token}`);
    }
  };

  const copiar = async () => {
    if (!nuevo) return;
    try {
      await navigator.clipboard.writeText(nuevo);
      setCopiado(true);
    } catch {
      // Sin portapapeles, el enlace sigue a la vista para copiarlo a mano.
      setCopiado(false);
    }
  };

  // R2d: WhatsApp con el mensaje y el enlace, sin número; la propietaria elige el contacto.
  const whatsapp = nuevo
    ? `https://wa.me/?text=${encodeURIComponent(t("mensaje", { nombre: inquilino.nombre, inmueble: nombreInmueble, enlace: nuevo }))}`
    : null;

  return (
    <div className={propias.documento}>
      {error && <Aviso tipo="error">{te(error)}</Aviso>}

      {nuevo && (
        <div className={propias.enLinea}>
          <label className={formulario.etiqueta} htmlFor={`enlace-${inquilino.id}`}>
            {t("nuevo")}
          </label>
          <input
            id={`enlace-${inquilino.id}`}
            className={formulario.entrada}
            readOnly
            value={nuevo}
            onFocus={(e) => e.currentTarget.select()}
          />
          <span className={propias.suave}>{t("soloAhora")}</span>
          <div className={propias.botones}>
            <button type="button" className={formulario.botonSecundario} onClick={() => setNuevo(null)}>
              {t("hecho")}
            </button>
            <button type="button" className={formulario.botonSecundario} onClick={() => void copiar()}>
              {copiado ? t("copiado") : t("copiar")}
            </button>
            <a href={whatsapp!} target="_blank" rel="noopener noreferrer" className={formulario.boton}>
              {t("whatsapp")}
            </a>
          </div>
        </div>
      )}

      {!enlace ? (
        !nuevo && <span className={propias.suave}>{t("explicacion")}</span>
      ) : (
        <>
          <span className={propias.suave}>
            {t("creado", { fecha: formatoFecha(enlace.creadoEn.slice(0, 10), idioma) })}{" "}
            {enlace.caducaEl === null
              ? t("mientrasViva")
              : enlace.disponible
                ? t("hasta", { fecha: formatoFecha(enlace.caducaEl, idioma) })
                : t("caducado", { fecha: formatoFecha(enlace.caducaEl, idioma) })}
          </span>
          {/* R2b: por defecto, habilitada. */}
          <label className={formulario.casilla}>
            <input
              type="checkbox"
              checked={descarga}
              disabled={enviando}
              onChange={(e) => {
                const valor = e.target.checked;
                setDescarga(valor);
                void pedir(ruta, { metodo: "PATCH", cuerpo: { permiteDescarga: valor } }).then((r) => {
                  if (r === null) setDescarga(!valor);
                });
              }}
            />
            <span>{t("permiteDescarga")}</span>
          </label>
        </>
      )}

      {confirmando ? (
        <div className={propias.confirmacion}>
          <span>{confirmando === "regenerar" ? t("regenerarAviso") : t("revocarAviso")}</span>
          <div className={propias.botones}>
            <button type="button" className={formulario.botonSecundario} onClick={() => setConfirmando(null)}>
              {t("cancelar")}
            </button>
            <button
              type="button"
              className={confirmando === "revocar" ? formulario.botonPeligro : formulario.boton}
              disabled={enviando}
              onClick={() => void (confirmando === "regenerar" ? generar(true) : pedir(ruta, { metodo: "DELETE" }))}
            >
              {confirmando === "regenerar" ? t("regenerar") : t("revocar")}
            </button>
          </div>
        </div>
      ) : (
        // Las acciones, juntas al pie: generar (si no hay enlace), ver su vista y,
        // apartadas a la derecha, regenerar y revocar.
        <div className={propias.pieEnlace} data-raya={enlace ? "" : undefined}>
          {!enlace && !nuevo && (
            <button type="button" className={formulario.boton} disabled={enviando} onClick={() => void generar(false)}>
              {t("generar")}
            </button>
          )}
          {/* R2f: ver su vista sin enlace, tenga o no; nunca de un inquilino borrado (R2e). */}
          {!inquilino.anonimizado && (
            <Link href={`/vista-previa/${inmuebleId}/${inquilino.id}`} className={`${formulario.botonSecundario} ${propias.verComo}`}>
              <svg className={propias.ojo} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              {t("verComo", { nombre: inquilino.nombre })}
            </Link>
          )}
          {enlace && (
            <div className={propias.gestion}>
              <button type="button" className={formulario.botonEnlace} onClick={() => setConfirmando("regenerar")}>
                {t("regenerar")}
              </button>
              <button type="button" className={formulario.botonEnlace} onClick={() => setConfirmando("revocar")}>
                {t("revocar")}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
