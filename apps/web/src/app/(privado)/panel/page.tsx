import { mesEnMadrid } from "@inquilinus/api";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { BarraReparto, MarcaTramo, tramosReparto } from "../../../componentes/BarraReparto";
import { NombreGasto, PuntoColor } from "../../../componentes/ColorGasto";
import formulario from "../../../componentes/formulario.module.css";
import { formatoEuros } from "../../../lib/dinero";
import { formatoFecha, formatoNombreMes } from "../../../lib/fechas";
import { atrasadoDelPanel, mesDeConcepto } from "../../../lib/panel";
import { panelDe, planDe, usuarioActual } from "../../../servidor/api";
import estilos from "../privado.module.css";
import propias from "./panel.module.css";

export async function generateMetadata() {
  const t = await getTranslations("Panel");
  return { title: t("titulo") };
}

/**
 * Panel principal (spec 009, R1–R5b): qué hay pendiente de cobro, en qué casa
 * y de quién. Al tocar un inquilino se abren los cobros de su inmueble.
 */
export default async function PanelPrincipal() {
  const t = await getTranslations("Panel");
  const idioma = await getLocale();
  const usuario = await usuarioActual();
  const [panel, plan] = usuario ? await Promise.all([panelDe(usuario), planDe(usuario)]) : [null, null];
  // Spec 010, R15c: en los 14 días anteriores al fin de la cortesía.
  const finCortesia = plan?.cortesia?.avisarFin ? plan.cortesia.hasta : null;
  const euros = (centimos: number) => formatoEuros(centimos, idioma);
  const saludo = usuario?.nombre ? t("saludoNombre", { nombre: usuario.nombre }) : t("saludo");

  if (!panel || (panel.inmuebles.length === 0 && panel.avisos.bloqueados === 0)) {
    return (
      <>
        <h1 className={estilos.titulo}>{saludo}</h1>
        <section className={estilos.seccion}>
          <h2>{t("vacioTitulo")}</h2>
          <p className={estilos.suave}>{t("vacioTexto")}</p>
          <div>
            <Link href="/inmuebles/nuevo" className={formulario.boton}>
              {t("anadirInmueble")}
            </Link>
          </div>
        </section>
      </>
    );
  }

  const { avisos } = panel;
  const mesActual = mesEnMadrid();
  const atrasado = atrasadoDelPanel(panel);
  const hayAvisos =
    avisos.desactualizados.length > 0 || avisos.porRevisar.length > 0 || avisos.bloqueados > 0 || finCortesia !== null;

  return (
    <>
      <h1 className={estilos.titulo}>{saludo}</h1>

      {/* R1: lo que te deben, grande; debajo, lo atrasado y lo cobrado en el mes. */}
      <section className={propias.resumen} aria-label={t("resumen")}>
        <span className={propias.etiquetaCifra}>{t("teDeben")}</span>
        <span className={propias.valor}>{euros(panel.totalPendiente)}</span>
        <span className={propias.detalleResumen}>
          {atrasado > 0 && <span className={propias.pastillaAtrasado}>{t("atrasadoResumen", { importe: euros(atrasado) })}</span>}
          <span>{t("cobradoEnMes", { mes: formatoNombreMes(mesActual, idioma), importe: euros(panel.cobradoEsteMes) })}</span>
        </span>
      </section>

      {/* R4 y R5b */}
      {hayAvisos && (
        <section className={propias.avisos} aria-labelledby="titulo-avisos">
          <h2 id="titulo-avisos" className={propias.tituloAvisos}>
            {t("avisos")}
          </h2>
          <ul className={propias.listaAvisos}>
            {avisos.porRevisar.map((a) => (
              <li key={`revisar-${a.inmuebleId}`}>
                <Link href={`/inmuebles/${a.inmuebleId}/facturas`} className={formulario.enlace}>
                  {t("avisoPorRevisar", { n: a.facturas, inmueble: a.nombre })}
                </Link>
              </li>
            ))}
            {avisos.desactualizados.map((a) => (
              <li key={a.inmuebleId}>
                <Link href={`/inmuebles/${a.inmuebleId}/cobros`} className={formulario.enlace}>
                  {t("avisoDesactualizados", { n: a.cobros, inmueble: a.nombre })}
                </Link>
              </li>
            ))}
            {avisos.bloqueados > 0 && (
              <li>
                <Link href="/inmuebles" className={formulario.enlace}>
                  {t("avisoBloqueados", { n: avisos.bloqueados })}
                </Link>
              </li>
            )}
            {finCortesia && (
              <li>
                <Link href="/ajustes#plan" className={formulario.enlace}>
                  {t("avisoFinCortesia", { fecha: formatoFecha(finCortesia, idioma) })}
                </Link>
              </li>
            )}
          </ul>
        </section>
      )}

      {/* R2 y R3: una tarjeta por inmueble, con la barra de reparto de lo pendiente por inquilino. */}
      <section aria-labelledby="titulo-pendientes" className={propias.bloque}>
        <h2 id="titulo-pendientes" className={propias.tituloBloque}>
          {t("pendientes")}
        </h2>
        {panel.pendientes.length === 0 ? (
          <p className={estilos.suave}>{t("sinPendientes")}</p>
        ) : (
          <ul className={propias.hojas}>
            {panel.pendientes.map((inmueble) => {
              const totales = inmueble.inquilinos.map((q) => q.total);
              const tramos = tramosReparto(totales);
              return (
                <li key={inmueble.inmuebleId} className={propias.hoja}>
                  <div className={propias.fila}>
                    <span className={propias.nombreInmueble}>{inmueble.nombre}</span>
                    <span className={propias.importe}>{euros(inmueble.total)}</span>
                  </div>
                  <BarraReparto partes={totales} sinOcupar={0} fina />
                  <ul className={propias.inquilinos}>
                    {inmueble.inquilinos.map((q, i) => (
                      <li key={q.inquilinoId}>
                        {/* R5: el inquilino lleva a los cobros de su inmueble. */}
                        <Link href={`/inmuebles/${inmueble.inmuebleId}/cobros`} className={propias.enlaceInquilino}>
                          <span className={propias.fila}>
                            <span className={propias.quien}>
                              <MarcaTramo tramo={tramos[i] ?? null} />
                              <span className={propias.nombre}>{q.nombre}</span>
                            </span>
                            <span className={propias.importe}>{euros(q.total)}</span>
                          </span>
                          <span className={propias.conceptos}>
                            {q.conceptos.map((c) => (
                              <span key={c.id} className={propias.concepto} data-atrasado={c.atrasado ? "" : undefined}>
                                <span className={propias.queEs}>
                                  {c.tipo === "gasto" ? (
                                    <NombreGasto nombre={c.nombreGasto ?? t("gasto")} color={c.colorGasto} />
                                  ) : (
                                    <span className={propias.conPunto}>
                                      <PuntoColor color="alquiler" />
                                      {c.tipo === "alquiler" ? t("alquiler") : (c.liquidacion?.nombre ?? t("gasto"))}
                                    </span>
                                  )}
                                  <span className={propias.mes}>{mesDeConcepto(c.mes, mesActual, idioma)}</span>
                                  {/* R3: lo atrasado lo dice en texto, no solo con el color. */}
                                  {c.atrasado && <span className={propias.etiquetaAtrasado}>{t("atrasado")}</span>}
                                </span>
                                <span className={propias.importeConcepto}>{euros(c.importe)}</span>
                              </span>
                            ))}
                          </span>
                        </Link>
                        {/* Spec 011, R12: la liquidación se despliega en cada factura con la parte del inquilino. */}
                        {q.conceptos.map((c) =>
                          c.liquidacion ? (
                            <details key={`detalle-${c.id}`} className={propias.desglose}>
                              <summary>{t("verLiquidacion", { nombre: c.liquidacion.nombre })}</summary>
                              <ul className={propias.partes}>
                                {c.liquidacion.partes.map((p) => (
                                  <li key={p.id} className={propias.parte}>
                                    <span className={propias.fila}>
                                      <span>
                                        <strong>
                                          <NombreGasto nombre={p.nombreGasto ?? t("gasto")} color={p.colorGasto} />
                                        </strong>{" "}
                                        {t("periodo", {
                                          inicio: formatoFecha(p.periodoInicio, idioma),
                                          fin: formatoFecha(p.periodoFin, idioma),
                                        })}
                                      </span>
                                      <span className={propias.importe}>{euros(p.importe)}</span>
                                    </span>
                                    <span className={estilos.suave}>
                                      {t("detalleParte", { total: euros(p.importeFactura), n: p.dias })} ·{" "}
                                      {p.pagadoEn ? t("pagadaEl", { fecha: formatoFecha(p.pagadoEn, idioma) }) : t("pendienteParte")}
                                    </span>
                                    <span className={propias.enlaces}>
                                      <Link
                                        href={`/inmuebles/${inmueble.inmuebleId}/facturas?vista=todas#factura-${p.facturaId}`}
                                        className={formulario.enlace}
                                      >
                                        {t("verCalculo")}
                                      </Link>
                                      <a
                                        href={`/api/inmuebles/${inmueble.inmuebleId}/facturas/${p.facturaId}/pdf`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={formulario.enlace}
                                      >
                                        {t("verPdf")}
                                      </a>
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </details>
                          ) : null,
                        )}
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* R5 */}
      <section aria-labelledby="titulo-inmuebles" className={propias.bloque}>
        <h2 id="titulo-inmuebles" className={propias.tituloBloque}>
          {t("tusInmuebles")}
        </h2>
        <ul className={propias.tarjetas}>
          {panel.inmuebles.map((i) => (
            <li key={i.id}>
              <Link href={`/inmuebles/${i.id}`} className={propias.tarjeta}>
                <span className={propias.nombreInmueble}>{i.nombre}</span>
                <span className={i.pendiente > 0 ? propias.importe : propias.alDia}>
                  {i.pendiente > 0 ? t("tarjetaPendiente", { importe: euros(i.pendiente) }) : t("alDia")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
