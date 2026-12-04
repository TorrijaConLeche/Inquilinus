"use client";
import type { Habitacion, Inquilino, Ocupacion } from "@inquilinus/contracts";
import { esInquilinoAntiguo, estanciaVigente } from "@inquilinus/domain";
import { useLocale, useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Aviso } from "../../../../componentes/Aviso";
import { Campo } from "../../../../componentes/Campo";
import formulario from "../../../../componentes/formulario.module.css";
import { MenuAcciones, type ElementoMenu } from "../../../../componentes/MenuAcciones";
import { estanciaDeFicha } from "../../../../lib/detalle-inmueble";
import { formatoFecha } from "../../../../lib/fechas";
import { useAccion } from "../../../../lib/use-accion";
import estilos from "../../privado.module.css";
import { CasillasInquilino } from "./CasillasInquilino";
import propias from "./detalle.module.css";
import ficha from "./ficha.module.css";

/** Qué formulario está abierto: uno cada vez en toda la sección. */
type Abierto =
  | { tipo: "renombrar" | "salida" | "cambio" | "estancia" | "borrar" | "estancias"; inquilinoId: string }
  | { tipo: "corregir"; inquilinoId: string; ocupacion: Ocupacion }
  | { tipo: "nuevo" }
  | null;

/** Inquilinos y sus estancias (spec 007, R6–R9); antiguos aparte (R11d) y borrado o anonimizado (R12). */
export function Inquilinos({
  inmuebleId,
  nombreInmueble,
  inquilinos,
  habitaciones,
  hoy,
}: {
  inmuebleId: string;
  /** Para el mensaje de WhatsApp del enlace (spec 004, R2d). */
  nombreInmueble: string;
  inquilinos: Inquilino[];
  habitaciones: Habitacion[];
  hoy: string;
}) {
  const t = useTranslations("Detalle");
  const te = useTranslations("Errores");
  const idioma = useLocale();
  const { enviando, error, ejecutar, limpiarError } = useAccion();
  const [abierto, setAbierto] = useState<Abierto>(null);
  const [nombre, setNombre] = useState("");
  const [habitacionId, setHabitacionId] = useState("");
  const [entrada, setEntrada] = useState(hoy);
  const [salida, setSalida] = useState(hoy);
  const [sigue, setSigue] = useState(true);

  const nombreHabitacion = (id: string) => habitaciones.find((h) => h.id === id)?.nombre ?? "—";
  const base = `/inmuebles/${inmuebleId}`;
  const cerrar = () => setAbierto(null);

  const abrir = (siguiente: Abierto, valores: Partial<{ nombre: string; habitacionId: string; entrada: string; salida: string | null }> = {}) => {
    limpiarError();
    setNombre(valores.nombre ?? "");
    setHabitacionId(valores.habitacionId ?? habitaciones[0]?.id ?? "");
    setEntrada(valores.entrada ?? hoy);
    setSalida(valores.salida ?? hoy);
    setSigue(valores.salida === null || valores.salida === undefined);
    setAbierto(siguiente);
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!abierto) return;
    switch (abierto.tipo) {
      case "estancias":
        return;
      case "nuevo":
        return ejecutar(
          `${base}/inquilinos`,
          { cuerpo: { nombre, ...(habitacionId && { ocupacion: { habitacionId, entrada } }) } },
          cerrar,
        );
      case "renombrar":
        return ejecutar(`${base}/inquilinos/${abierto.inquilinoId}`, { metodo: "PATCH", cuerpo: { nombre } }, cerrar);
      case "salida": {
        const abierta = inquilinos.find((q) => q.id === abierto.inquilinoId)?.ocupaciones.find((o) => o.salida === null);
        if (!abierta) return;
        return ejecutar(`${base}/ocupaciones/${abierta.id}`, { metodo: "PATCH", cuerpo: { salida } }, cerrar);
      }
      case "cambio":
        return ejecutar(`${base}/inquilinos/${abierto.inquilinoId}/cambio-habitacion`, { cuerpo: { habitacionId, fecha: entrada } }, cerrar);
      case "estancia":
        return ejecutar(`${base}/inquilinos/${abierto.inquilinoId}/ocupaciones`, { cuerpo: { habitacionId, entrada } }, cerrar);
      case "borrar":
        return ejecutar(`${base}/inquilinos/${abierto.inquilinoId}`, { metodo: "DELETE" }, cerrar);
      case "corregir":
        return ejecutar(
          `${base}/ocupaciones/${abierto.ocupacion.id}`,
          { metodo: "PATCH", cuerpo: { entrada, salida: sigue ? null : salida } },
          cerrar,
        );
    }
  };

  const selectorHabitacion = (opciones: Habitacion[], conVacia = false) => (
    <div className={formulario.campo}>
      <label htmlFor="habitacion-inquilino" className={formulario.etiqueta}>
        {t("habitacion")}
      </label>
      <select
        id="habitacion-inquilino"
        className={propias.selector}
        value={habitacionId}
        onChange={(e) => setHabitacionId(e.target.value)}
      >
        {conVacia && <option value="">{t("sinHabitacion")}</option>}
        {opciones.map((h) => (
          <option key={h.id} value={h.id}>
            {h.nombre}
          </option>
        ))}
      </select>
    </div>
  );

  const botones = (texto: string, deshabilitado = false) => (
    <div className={propias.botones}>
      <button type="button" className={formulario.botonSecundario} onClick={cerrar}>
        {t("cancelar")}
      </button>
      <button type="submit" className={formulario.boton} disabled={enviando || deshabilitado}>
        {texto}
      </button>
    </div>
  );

  const formularioDe = (q: Inquilino) => {
    if (!abierto || abierto.tipo === "nuevo" || abierto.inquilinoId !== q.id) return null;
    const abierta = q.ocupaciones.find((o) => o.salida === null);
    return (
      <form className={propias.enLinea} onSubmit={enviar} noValidate>
        {error && <Aviso tipo="error">{te(error)}</Aviso>}
        {/* R16c: las estancias, cada una con «Corregir fechas». */}
        {abierto.tipo === "estancias" && (
          <>
            <ul className={propias.estancias}>
              {q.ocupaciones.map((o) => (
                <li key={o.id} className={propias.fila}>
                  <span>
                    {nombreHabitacion(o.habitacionId)}{" "}
                    <span className={propias.suave}>
                      {o.salida === null
                        ? t("desdeFecha", { fecha: formatoFecha(o.entrada, idioma) })
                        : t("entreFechas", { entrada: formatoFecha(o.entrada, idioma), salida: formatoFecha(o.salida, idioma) })}
                    </span>
                  </span>
                  <button
                    type="button"
                    className={formulario.botonEnlace}
                    onClick={() => abrir({ tipo: "corregir", inquilinoId: q.id, ocupacion: o }, { entrada: o.entrada, salida: o.salida })}
                  >
                    {t("corregirFechas")}
                  </button>
                </li>
              ))}
            </ul>
            <div className={propias.botones}>
              <button type="button" className={formulario.botonSecundario} onClick={cerrar}>
                {t("cerrar")}
              </button>
            </div>
          </>
        )}
        {abierto.tipo === "renombrar" && (
          <>
            <Campo etiqueta={t("nombreInquilino")} autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} />
            {botones(t("guardar"), !nombre.trim())}
          </>
        )}
        {abierto.tipo === "salida" && (
          <>
            <Campo etiqueta={t("fechaSalida")} type="date" autoFocus value={salida} onChange={(e) => setSalida(e.target.value)} />
            <p className={propias.suave}>{t("salidaExplicacion")}</p>
            {botones(t("registrarSalida"))}
          </>
        )}
        {abierto.tipo === "cambio" && (
          <>
            <div className={propias.dosColumnas}>
              {selectorHabitacion(habitaciones.filter((h) => h.id !== abierta?.habitacionId && !h.archivada))}
              <Campo etiqueta={t("fechaCambio")} type="date" value={entrada} onChange={(e) => setEntrada(e.target.value)} />
            </div>
            <p className={propias.suave}>{t("cambioExplicacion")}</p>
            {botones(t("cambiarHabitacion"), !habitacionId)}
          </>
        )}
        {abierto.tipo === "estancia" && (
          <>
            <div className={propias.dosColumnas}>
              {selectorHabitacion(habitaciones.filter((h) => !h.archivada))}
              <Campo etiqueta={t("fechaEntrada")} type="date" value={entrada} onChange={(e) => setEntrada(e.target.value)} />
            </div>
            {botones(t("anadirEstancia"))}
          </>
        )}
        {abierto.tipo === "borrar" && (
          <>
            <p>{q.conHistorial ? t("confirmarAnonimizar", { nombre: q.nombre }) : t("confirmarBorrarInquilino", { nombre: q.nombre })}</p>
            <div className={propias.botones}>
              <button type="button" className={formulario.botonSecundario} onClick={cerrar}>
                {t("cancelar")}
              </button>
              <button type="submit" className={formulario.botonPeligro} disabled={enviando}>
                {q.conHistorial ? t("siAnonimizar") : t("siBorrar")}
              </button>
            </div>
          </>
        )}
        {abierto.tipo === "corregir" && (
          <>
            <p className={propias.suave}>{nombreHabitacion(abierto.ocupacion.habitacionId)}</p>
            <div className={propias.dosColumnas}>
              <Campo etiqueta={t("fechaEntrada")} type="date" value={entrada} onChange={(e) => setEntrada(e.target.value)} />
              {!sigue && (
                <Campo etiqueta={t("fechaSalida")} type="date" value={salida} onChange={(e) => setSalida(e.target.value)} />
              )}
            </div>
            <label className={formulario.casilla}>
              <input type="checkbox" checked={sigue} onChange={(e) => setSigue(e.target.checked)} />
              <span>{t("sigueViviendo")}</span>
            </label>
            {botones(t("guardar"))}
          </>
        )}
      </form>
    );
  };

  /** R11d: antiguo = tuvo estancias y todas terminaron antes de hoy. Los anonimizados siempre lo son. */
  const antiguos = inquilinos.filter((q) => q.anonimizado || esInquilinoAntiguo(q.ocupaciones, hoy));
  const actuales = inquilinos.filter((q) => !antiguos.includes(q));

  const elemento = (q: Inquilino) => {
    const abierta = q.ocupaciones.find((o) => o.salida === null);
    // R12: solo se borra a quien no vive allí ni va a vivir.
    const borrable = !q.ocupaciones.some((o) => estanciaVigente(o, hoy));
    const resumen = estanciaDeFicha(q.ocupaciones, hoy);
    const fechaResumen = resumen && (resumen.momento === "hasta" ? resumen.estancia.salida! : resumen.estancia.entrada);
    // R16c: lo que se hace con la persona va en «Más acciones».
    const acciones: ElementoMenu[] = q.anonimizado
      ? []
      : [
          ...(q.ocupaciones.length > 0 ? [{ texto: t("estancias"), alElegir: () => abrir({ tipo: "estancias", inquilinoId: q.id }) }] : []),
          ...(abierta
            ? [
                { texto: t("registrarSalida"), alElegir: () => abrir({ tipo: "salida", inquilinoId: q.id }) },
                {
                  texto: t("cambiarHabitacion"),
                  alElegir: () =>
                    abrir(
                      { tipo: "cambio", inquilinoId: q.id },
                      { habitacionId: habitaciones.find((h) => h.id !== abierta.habitacionId && !h.archivada)?.id ?? "" },
                    ),
                },
              ]
            : [{ texto: t("anadirEstancia"), alElegir: () => abrir({ tipo: "estancia", inquilinoId: q.id }) }]),
          { texto: t("renombrar"), alElegir: () => abrir({ tipo: "renombrar", inquilinoId: q.id }, { nombre: q.nombre }) },
          ...(borrable ? [{ texto: t("borrar"), peligro: true, alElegir: () => abrir({ tipo: "borrar", inquilinoId: q.id }) }] : []),
        ];

    return (
      <li key={q.id} className={ficha.ficha}>
        <div className={ficha.cabecera}>
          <span className={ficha.inicial} aria-hidden="true">
            {[...q.nombre.trim()][0]?.toLocaleUpperCase(idioma) ?? "?"}
          </span>
          <div className={ficha.quien}>
            <span className={ficha.nombre}>{q.nombre}</span>
            <span className={propias.suave}>
              {resumen && fechaResumen
                ? t(resumen.momento === "desde" ? "fichaDesde" : resumen.momento === "entra" ? "fichaEntra" : "fichaHasta", {
                    habitacion: nombreHabitacion(resumen.estancia.habitacionId),
                    fecha: formatoFecha(fechaResumen, idioma),
                  })
                : t("sinEstancias")}
            </span>
          </div>
          {q.anonimizado && <span className={propias.etiquetaEstado}>{t("anonimizado")}</span>}
          {acciones.length > 0 && <MenuAcciones etiqueta={t("masAccionesDe", { nombre: q.nombre })} elementos={acciones} />}
        </div>
        {/* R12: un inquilino anonimizado ya no se puede editar ni tiene casillas. */}
        {!q.anonimizado && formularioDe(q)}
        {!q.anonimizado && <CasillasInquilino inmuebleId={inmuebleId} nombreInmueble={nombreInmueble} inquilino={q} />}
      </li>
    );
  };

  return (
    <section className={estilos.seccion} aria-labelledby="titulo-inquilinos">
      <div className={estilos.cabeceraPestana}>
        <h2 id="titulo-inquilinos">{t("inquilinos")}</h2>
        {abierto?.tipo !== "nuevo" && (
          <button type="button" className={formulario.botonSecundario} onClick={() => abrir({ tipo: "nuevo" })}>
            {t("anadirInquilino")}
          </button>
        )}
      </div>

      {abierto?.tipo === "nuevo" && (
        <form className={propias.enLinea} onSubmit={enviar} noValidate>
          {error && <Aviso tipo="error">{te(error)}</Aviso>}
          <Campo etiqueta={t("nombreInquilino")} autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <div className={propias.dosColumnas}>
            {selectorHabitacion(habitaciones.filter((h) => !h.archivada), true)}
            {habitacionId && (
              <Campo etiqueta={t("fechaEntrada")} type="date" value={entrada} onChange={(e) => setEntrada(e.target.value)} />
            )}
          </div>
          <p className={propias.suave}>{t("soloNombre")}</p>
          {botones(t("anadirInquilino"), !nombre.trim())}
        </form>
      )}

      {actuales.length === 0 && (
        <p className={propias.suave}>{antiguos.length === 0 ? t("sinInquilinos") : t("sinInquilinosActuales")}</p>
      )}
      <ul className={ficha.fichas}>{actuales.map(elemento)}</ul>
      {antiguos.length > 0 && (
        <details className={propias.archivadas}>
          <summary>{t("antiguos", { n: antiguos.length })}</summary>
          <ul className={ficha.fichas}>{antiguos.map(elemento)}</ul>
        </details>
      )}
    </section>
  );
}
