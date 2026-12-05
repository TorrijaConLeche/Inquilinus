"use client";
import type { VistaInquilino } from "@inquilinus/contracts";
import { COOKIE_IDIOMA, IDIOMAS } from "@inquilinus/contracts/idiomas";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Aviso } from "../../../componentes/Aviso";
import { BarraReparto, ConTramo, tramosReparto } from "../../../componentes/BarraReparto";
import { NombreGasto, PuntoColor } from "../../../componentes/ColorGasto";
import formulario from "../../../componentes/formulario.module.css";
import { Marca } from "../../../componentes/Marca";
import { Timeline, type SeleccionTimeline } from "../../../componentes/timeline/Timeline";
import { Ventana } from "../../../componentes/Ventana";
import { formatoEuros } from "../../../lib/dinero";
import { formatoDiaMes, formatoFecha, formatoMes } from "../../../lib/fechas";
import { mesDeConcepto } from "../../../lib/panel";
import { guardarPreferencia } from "../../../lib/preferencias";
import { lineasPagadas, lineasPendientes } from "../../../lib/vista";
import estilos from "./vista.module.css";

type Cobro = VistaInquilino["cobros"][number];
type Gasto = VistaInquilino["gastos"][number];

/**
 * Vista del inquilino (spec 004, R5–R12), como un recibo: arriba lo que le falta por
 * pagar, cosa a cosa y con el cálculo de cada una; debajo, lo ya pagado con filtros, y
 * al final, plegada, la línea de tiempo con su fila resaltada y solo su dinero.
 * Nunca lo de los demás (R7b). `rutaPdf`: la de las facturas con el enlace, o la de la
 * propietaria en su vista previa (R2f).
 */
export function VistaPublica({ vista, rutaPdf, hoy }: { vista: VistaInquilino; rutaPdf: string; hoy: string }) {
  const t = useTranslations("Vista");
  const idioma = useLocale();
  const router = useRouter();
  const [abierta, setAbierta] = useState<SeleccionTimeline | null>(null);
  const [verTimeline, setVerTimeline] = useState(false);
  const [tipo, setTipo] = useState<string>("todo");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const euros = (c: number) => formatoEuros(c, idioma);
  const tipoDe = (id: string | null) => vista.timeline.tiposGasto.find((tg) => tg.id === id);
  const mesActual = hoy.slice(0, 7);

  // R12: el idioma del navegador, o el elegido aquí (se recuerda en este navegador).
  const cambiarIdioma = (nuevo: string) => {
    guardarPreferencia(COOKIE_IDIOMA, nuevo);
    router.refresh();
  };

  const pendientes = lineasPendientes(vista, mesActual);

  // R6 y R6b: lo pagado, lo más reciente primero, con filtros por tipo y fechas.
  const todasPagadas = lineasPagadas(vista);
  const pagadas = todasPagadas
    .filter((l) => tipo === "todo" || l.filtro === tipo)
    .filter((l) => (!desde || l.fecha >= desde) && (!hasta || l.fecha <= hasta));

  const tiposConGasto = vista.timeline.tiposGasto.filter((tg) => vista.gastos.some((g) => g.tipoGastoId === tg.id));
  const cobroAbierto = abierta?.tipo === "alquiler" ? vista.cobros.find((c) => abierta.cobroIds.includes(c.id)) : undefined;
  const gastoAbierto = abierta?.tipo === "factura" ? vista.gastos.find((g) => g.facturaId === abierta.facturaId) : undefined;

  const tituloGasto = (g: Gasto) => (
    <>
      <NombreGasto nombre={tipoDe(g.tipoGastoId)?.nombre ?? t("gasto")} color={tipoDe(g.tipoGastoId)?.color} />
      <span className={estilos.cuando}>
        {t("periodo", { desde: formatoFecha(g.periodoInicio, idioma), hasta: formatoFecha(g.periodoFin, idioma) })}
      </span>
    </>
  );

  return (
    <main className={estilos.pagina}>
      <div className={estilos.barra}>
        <Marca texto={t("marca")} />
        <div className={estilos.idiomas} role="group" aria-label={t("idioma")}>
          {IDIOMAS.map((i) => (
            <button key={i} type="button" aria-pressed={idioma === i} onClick={() => cambiarIdioma(i)}>
              {i.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <header className={estilos.cabecera}>
        <h1 className={estilos.titulo}>{t("hola", { nombre: vista.inquilino.nombre })}</h1>
        <p className={estilos.suave}>{t("intro", { inmueble: vista.inmueble.nombre })}</p>
      </header>

      {/* R11b */}
      {vista.inmueble.bloqueado && <Aviso tipo="info">{t("bloqueado")}</Aviso>}

      {/* R5: el total y, debajo, cada cosa que falta; lo atrasado primero. */}
      <section className={estilos.recibo} aria-labelledby="titulo-pendiente">
        <div className={estilos.total}>
          <h2 id="titulo-pendiente" className={estilos.etiquetaTotal}>
            {t("pendiente")}
          </h2>
          <strong className={estilos.cifra}>{euros(vista.pendiente)}</strong>
          {vista.pendiente === 0 && <span className={estilos.pagado}>{t("alDia")}</span>}
        </div>
        {pendientes.length > 0 && (
          <ul className={estilos.lineasRecibo}>
            {pendientes.map((l) => (
              <li key={l.clave}>
                <Linea
                  titulo={
                    l.tipo === "alquiler" ? (
                      <>
                        <span className={estilos.conPunto}>
                          <PuntoColor color="alquiler" />
                          {t("alquiler")}
                        </span>
                        <span className={estilos.cuando}>{mesDeConcepto(l.mes, mesActual, idioma)}</span>
                      </>
                    ) : l.tipo === "gasto" ? (
                      tituloGasto(l.gasto)
                    ) : (
                      <span>{l.liquidacion.nombre}</span>
                    )
                  }
                  atrasado={l.atrasado}
                  importe={euros(l.importe)}
                >
                  {l.tipo === "alquiler" ? (
                    <DetalleCobro cobro={l.cobro} />
                  ) : l.tipo === "gasto" ? (
                    <DetalleGasto gasto={l.gasto} vista={vista} rutaPdf={rutaPdf} />
                  ) : (
                    <GastosDeLiquidacion gastos={l.gastos} vista={vista} />
                  )}
                </Linea>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* R6 y R6b */}
      <section className={estilos.seccion} aria-labelledby="titulo-pagado">
        <h2 id="titulo-pagado" className={estilos.tituloSeccion}>
          {t("yaPagado")}
        </h2>
        {todasPagadas.length === 0 ? (
          <p className={estilos.suave}>{t("nadaPagado")}</p>
        ) : (
          <>
            <div className={estilos.filtros}>
              <label className={formulario.campo}>
                <span className={formulario.etiqueta}>{t("filtroTipo")}</span>
                <select className={formulario.entrada} value={tipo} onChange={(e) => setTipo(e.target.value)}>
                  <option value="todo">{t("todo")}</option>
                  <option value="alquiler">{t("alquiler")}</option>
                  {tiposConGasto.map((tg) => (
                    <option key={tg.id} value={tg.id}>
                      {tg.nombre}
                    </option>
                  ))}
                  {vista.liquidaciones.length > 0 && <option value="liquidaciones">{t("liquidaciones")}</option>}
                  {vista.fianza && <option value="fianza">{t("fianza")}</option>}
                </select>
              </label>
              <label className={formulario.campo}>
                <span className={formulario.etiqueta}>{t("desde")}</span>
                <input type="date" className={formulario.entrada} value={desde} onChange={(e) => setDesde(e.target.value)} />
              </label>
              <label className={formulario.campo}>
                <span className={formulario.etiqueta}>{t("hasta")}</span>
                <input type="date" className={formulario.entrada} value={hasta} onChange={(e) => setHasta(e.target.value)} />
              </label>
            </div>
            {pagadas.length === 0 ? (
              <p className={estilos.suave}>{t("nada")}</p>
            ) : (
              <ul className={estilos.lineasPagadas}>
                {pagadas.map((l) => (
                  <li key={l.clave}>
                    {l.tipo === "alquiler" ? (
                      <Linea
                        titulo={
                          <span className={estilos.conPunto}>
                            <PuntoColor color="alquiler" />
                            {t("alquilerDe", { mes: formatoMes(l.cobro.mes, idioma) })}
                          </span>
                        }
                        importe={euros(l.cobro.importe)}
                        estado={<EstadoPago pagadoEn={l.cobro.pagadoEn} />}
                      >
                        <DetalleCobro cobro={l.cobro} />
                      </Linea>
                    ) : l.tipo === "gasto" ? (
                      <Linea titulo={tituloGasto(l.gasto)} importe={euros(l.gasto.importe)} estado={<EstadoPago pagadoEn={l.gasto.pagadoEn} />}>
                        <DetalleGasto gasto={l.gasto} vista={vista} rutaPdf={rutaPdf} />
                      </Linea>
                    ) : l.tipo === "liquidacion" ? (
                      <Linea
                        titulo={<span>{l.liquidacion.nombre}</span>}
                        importe={euros(l.liquidacion.total)}
                        estado={<span className={estilos.pagado}>{t("estados.pagada")}</span>}
                      >
                        <GastosDeLiquidacion gastos={l.gastos} vista={vista} />
                      </Linea>
                    ) : (
                      <Linea titulo={<span>{t("fianza")}</span>} importe={euros(l.fianza.importe)}>
                        <ul className={estilos.lineas}>
                          {l.fianza.recibidaEn && <li>{t("fianzaRecibida", { fecha: formatoFecha(l.fianza.recibidaEn, idioma) })}</li>}
                          {l.fianza.devueltaEn && (
                            <li>
                              {t("fianzaDevuelta", {
                                fecha: formatoFecha(l.fianza.devueltaEn, idioma),
                                importe: euros(l.fianza.importeDevuelto ?? 0),
                              })}
                            </li>
                          )}
                        </ul>
                      </Linea>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      {/* R6d: la línea de tiempo, plegada al final. Se monta al abrirla, con su ancho real. */}
      <details className={estilos.plegadoTimeline} onToggle={(e) => setVerTimeline(e.currentTarget.open)}>
        <summary className={estilos.resumenTimeline}>{t("verTimeline")}</summary>
        <p className={estilos.suave}>{t("timelineAyuda")}</p>
        {verTimeline && <Timeline datos={vista.timeline} hoy={hoy} alPulsar={setAbierta} resaltado={vista.inquilino.id} />}
      </details>

      <p className={estilos.pie}>{t("pie")}</p>

      {/* Spec 006, R11 y R12 para el inquilino: solo lo suyo. */}
      {cobroAbierto && (
        <Ventana titulo={t("alquilerDe", { mes: formatoMes(cobroAbierto.mes, idioma) })} alCerrar={() => setAbierta(null)}>
          <DetalleCobro cobro={cobroAbierto} />
        </Ventana>
      )}
      {gastoAbierto && (
        <Ventana
          titulo={
            <NombreGasto nombre={tipoDe(gastoAbierto.tipoGastoId)?.nombre ?? t("gasto")} color={tipoDe(gastoAbierto.tipoGastoId)?.color} />
          }
          alCerrar={() => setAbierta(null)}
        >
          <DetalleGasto gasto={gastoAbierto} vista={vista} rutaPdf={rutaPdf} />
        </Ventana>
      )}
    </main>
  );
}

/** Una línea que se despliega en su detalle: qué es (y si va atrasado), su importe y su estado. */
function Linea({
  titulo,
  importe,
  estado,
  atrasado = false,
  children,
}: {
  titulo: ReactNode;
  importe: string;
  estado?: ReactNode;
  atrasado?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations("Vista");
  return (
    <details className={estilos.elemento}>
      <summary className={estilos.resumen}>
        <span className={estilos.concepto}>
          {titulo}
          {/* R5: lo atrasado lo dice en texto, no solo con el color. */}
          {atrasado && <span className={estilos.atrasado}>{t("atrasado")}</span>}
        </span>
        <span className={estilos.derecha}>
          <strong className={estilos.importe}>{importe}</strong>
          {estado}
        </span>
      </summary>
      <div className={estilos.detalle}>{children}</div>
    </details>
  );
}

function EstadoPago({ pagadoEn }: { pagadoEn: string | null }) {
  const t = useTranslations("Vista");
  const idioma = useLocale();
  return pagadoEn ? (
    <span className={estilos.pagado}>{t("pagadoEl", { fecha: formatoFecha(pagadoEn, idioma) })}</span>
  ) : (
    <span className={estilos.pendiente}>{t("estados.pendiente")}</span>
  );
}

/** R6 y spec 006, R11: renta, recargo con su explicación, importe y si está pagado. */
function DetalleCobro({ cobro }: { cobro: Cobro }) {
  const t = useTranslations("Vista");
  const idioma = useLocale();
  const euros = (c: number) => formatoEuros(c, idioma);
  return (
    <ul className={estilos.lineas}>
      <li>{t("renta", { importe: euros(cobro.renta) })}</li>
      {cobro.recargoVacios > 0 && <li>{t("recargo", { importe: euros(cobro.recargoVacios) })}</li>}
      {cobro.vacios.map((v) => (
        <li key={`${v.habitacion}-${v.desde}`} className={estilos.suave}>
          {t("vacia", { habitacion: v.habitacion, desde: formatoFecha(v.desde, idioma), hasta: formatoFecha(v.hasta, idioma), n: v.entre })}
        </li>
      ))}
      <li>
        <strong>{t("total", { importe: euros(cobro.importe) })}</strong> · <EstadoPago pagadoEn={cobro.pagadoEn} />
      </li>
    </ul>
  );
}

/**
 * R6, R7 y R8: total de la factura, la barra de sus tramos de días (docs/estilo.md),
 * cada tramo con quién estaba y su parte, su total y el PDF si se puede.
 */
function DetalleGasto({ gasto, vista, rutaPdf }: { gasto: Gasto; vista: VistaInquilino; rutaPdf: string }) {
  const t = useTranslations("Vista");
  const idioma = useLocale();
  const euros = (c: number) => formatoEuros(c, idioma);
  const liquidacion = vista.liquidaciones.find((l) => l.id === gasto.liquidacionId);
  // Los tramos caen dentro del periodo de la factura, que ya lleva el año: aquí, solo día y mes.
  const dia = (f: string) => formatoDiaMes(f, idioma);
  const dias = gasto.tramos.map((tr) => tr.dias);
  const tramos = tramosReparto(dias);
  const lista = new Intl.ListFormat(idioma === "en" ? "en-GB" : "es-ES", { type: "conjunction" });
  return (
    <div className={estilos.calculo}>
      <p className={estilos.suave}>{t("totalFactura", { importe: euros(gasto.importeFactura) })}</p>
      {gasto.tramos.length > 1 && <BarraReparto partes={dias} sinOcupar={0} fina />}
      <ul className={estilos.lineas}>
        {gasto.tramos.map((tr, i) => (
          <li key={tr.desde}>
            <ConTramo tramo={gasto.tramos.length > 1 ? (tramos[i] ?? null) : null}>
              <span>
                {t(tr.conQuien.length === 0 ? "tramoSolo" : "tramo", {
                  desde: dia(tr.desde),
                  hasta: dia(tr.hasta),
                  // «tú, Bruno y Carla».
                  con: lista.format([t("tu"), ...tr.conQuien]),
                  importe: euros(tr.importe),
                })}
              </span>
            </ConTramo>
          </li>
        ))}
        <li>
          <strong>{t("tuParte", { importe: euros(gasto.importe), n: gasto.dias })}</strong> · <EstadoPago pagadoEn={gasto.pagadoEn} />
        </li>
        {liquidacion && <li className={estilos.suave}>{t("enLiquidacion", { nombre: liquidacion.nombre })}</li>}
      </ul>
      {/* R8: el botón solo si la descarga está permitida. */}
      {vista.permiteDescarga && (
        <div>
          <a
            href={`${rutaPdf}/${gasto.facturaId}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className={formulario.botonSecundario}
          >
            {t("descargarPdf")}
          </a>
        </div>
      )}
    </div>
  );
}

/** Spec 011, R15: los gastos de una liquidación, con su parte y si está pagada. */
function GastosDeLiquidacion({ gastos, vista }: { gastos: Gasto[]; vista: VistaInquilino }) {
  const t = useTranslations("Vista");
  const idioma = useLocale();
  const tipoDe = (id: string | null) => vista.timeline.tiposGasto.find((tg) => tg.id === id);
  return (
    <div className={estilos.calculo}>
      <p className={estilos.suave}>{t("gastosLiquidacion")}</p>
      <ul className={estilos.lineas}>
        {gastos.map((g) => (
          <li key={g.parteId} className={estilos.lineaLiquidacion}>
            <span>
              <NombreGasto nombre={tipoDe(g.tipoGastoId)?.nombre ?? t("gasto")} color={tipoDe(g.tipoGastoId)?.color} />{" "}
              <span className={estilos.cuando}>
                {t("periodo", { desde: formatoFecha(g.periodoInicio, idioma), hasta: formatoFecha(g.periodoFin, idioma) })}
              </span>
            </span>
            <span className={estilos.derecha}>
              <strong className={estilos.importe}>{formatoEuros(g.importe, idioma)}</strong>
              <EstadoPago pagadoEn={g.pagadoEn} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
