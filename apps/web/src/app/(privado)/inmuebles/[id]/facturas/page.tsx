import { hoyEnMadrid } from "@inquilinus/api";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { vistaFacturas, VISTAS_FACTURAS } from "../../../../../lib/detalle-inmueble";
import { facturasDe, usuarioActual } from "../../../../../servidor/api";
import privado from "../../../privado.module.css";
import propias from "../detalle.module.css";
import { ConfirmarTodas } from "./ConfirmarTodas";
import { FacturaRepartida } from "./FacturaRepartida";
import { FilaFactura } from "./FilaFactura";
import { NuevaLiquidacion, PropuestaLiquidacion, TarjetaLiquidacion } from "./Liquidaciones";
import { RevisionFacturas } from "./RevisionFacturas";
import estilos from "./facturas.module.css";
import { SubidaFacturas } from "./SubidaFacturas";

export async function generateMetadata() {
  const t = await getTranslations("Facturas");
  return { title: t("titulo") };
}

const POR_REVISAR = ["subida", "propuesta", "error_extraccion"];

/**
 * Pestaña Facturas del inmueble (spec 003; spec 007, R16 y R16b): «Subir facturas» arriba y
 * tres vistas, Por revisar, Liquidaciones y Todas las facturas, con filas plegables.
 */
export default async function FacturasInmueble({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ vista?: string; lote?: string }>;
}) {
  const t = await getTranslations("Facturas");
  const tl = await getTranslations("Liquidaciones");
  const usuario = await usuarioActual();
  const datos = usuario ? await facturasDe(usuario, (await params).id) : null;
  if (!datos) notFound();
  const { inmueble, facturas, tiposGasto, inquilinos, liquidaciones } = datos;
  const hoy = hoyEnMadrid();
  const porRevisar = facturas.filter((f) => POR_REVISAR.includes(f.estado));
  // Las confirmadas, de la más reciente a la más antigua por periodo.
  const confirmadas = facturas
    .filter((f) => !POR_REVISAR.includes(f.estado))
    .sort((a, b) => (b.periodoInicio ?? "").localeCompare(a.periodoInicio ?? ""));
  const nombreTipo = (id: string | null) => tiposGasto.find((tg) => tg.id === id)?.nombre ?? "—";
  // Spec 011: las repartidas fuera de toda liquidación, de la más antigua a la más reciente.
  const sueltas = facturas
    .filter((f) => f.estado === "repartida" && f.liquidacionId === null)
    .sort((a, b) => (a.periodoInicio ?? "").localeCompare(b.periodoInicio ?? ""));
  // R4b: lotes sin nada por revisar y con al menos dos repartidas sueltas, del más reciente al más antiguo.
  const lotes = [...new Set(facturas.map((f) => f.lote))];
  const subidaDe = (lote: string) =>
    facturas.filter((f) => f.lote === lote).reduce((max, f) => (f.subidaEn > max ? f.subidaEn : max), "");
  const propuestas = lotes
    .filter((lote) => !porRevisar.some((f) => f.lote === lote))
    .map((lote) => ({ lote, facturaIds: sueltas.filter((f) => f.lote === lote).map((f) => f.id) }))
    .filter((p) => p.facturaIds.length >= 2)
    .sort((a, b) => subidaDe(b.lote).localeCompare(subidaDe(a.lote)));
  const nombreLiquidacion = (id: string | null) => liquidaciones.find((l) => l.id === id)?.nombre ?? null;
  const { vista: vistaPedida, lote } = await searchParams;
  const vista = vistaFacturas(vistaPedida, porRevisar.length);
  const nombresVista = { revisar: t("vistaRevisar", { n: porRevisar.length }), liquidaciones: tl("titulo"), todas: t("vistaTodas") };

  return (
    <>
      <SubidaFacturas inmuebleId={inmueble.id} abierta={facturas.length === 0}>
        <nav className={estilos.vistas} aria-label={t("vistas")}>
          {VISTAS_FACTURAS.map((v) => (
            <Link key={v} href={`/inmuebles/${inmueble.id}/facturas?vista=${v}`} aria-current={v === vista ? "page" : undefined}>
              {nombresVista[v]}
            </Link>
          ))}
        </nav>
      </SubidaFacturas>

      {vista === "revisar" && (
        <section className={privado.seccion} aria-labelledby="titulo-revisar">
          <h2 id="titulo-revisar">{t("porRevisar")}</h2>
          {porRevisar.length === 0 ? (
            <p className={propias.suave}>{t("nadaPorRevisar")}</p>
          ) : (
            <>
              <p className={propias.suave}>{t("revisarExplicacion")}</p>
              {/* R13b: el lote recién subido abre la ventana; la lista la vuelve a abrir con todas. */}
              <div className={estilos.accionesRevision}>
                <RevisionFacturas
                  inmuebleId={inmueble.id}
                  facturas={porRevisar}
                  tiposGasto={tiposGasto}
                  lote={lote && /^[0-9a-f-]{36}$/i.test(lote) ? lote : null}
                />
                {porRevisar.length > 1 && <ConfirmarTodas inmuebleId={inmueble.id} />}
              </div>
              <ul className={propias.lista}>
                {porRevisar.map((f) => (
                  <FilaFactura key={f.id} inmuebleId={inmueble.id} factura={f} tiposGasto={tiposGasto} />
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {vista === "liquidaciones" && (
        <section className={privado.seccion} aria-labelledby="titulo-liquidaciones">
          <h2 id="titulo-liquidaciones">{tl("titulo")}</h2>
          <p className={propias.suave}>{tl("explicacion")}</p>
          <PropuestaLiquidacion inmuebleId={inmueble.id} propuestas={propuestas} sueltas={sueltas} tiposGasto={tiposGasto} />
          {liquidaciones.length > 0 && (
            <ul className={estilos.listaPlegable}>
              {[...liquidaciones].reverse().map((l) => (
                <TarjetaLiquidacion
                  key={l.id}
                  inmuebleId={inmueble.id}
                  liquidacion={l}
                  facturas={confirmadas.filter((f) => f.liquidacionId === l.id && f.reparto)}
                  sueltas={sueltas}
                  tiposGasto={tiposGasto}
                  inquilinos={inquilinos}
                  hoy={hoy}
                />
              ))}
            </ul>
          )}
          <NuevaLiquidacion inmuebleId={inmueble.id} sueltas={sueltas} tiposGasto={tiposGasto} />
        </section>
      )}

      {vista === "todas" && (
        <section className={privado.seccion} aria-labelledby="titulo-confirmadas">
          <h2 id="titulo-confirmadas">{t("confirmadasTitulo")}</h2>
          {confirmadas.length === 0 ? (
            <p className={propias.suave}>{t("nadaConfirmado")}</p>
          ) : (
            <>
              <p className={propias.suave}>{t("confirmadasExplicacion")}</p>
              <ul className={estilos.listaPlegable}>
                {confirmadas.map((f) =>
                  f.reparto ? (
                    <FacturaRepartida
                      key={f.id}
                      inmuebleId={inmueble.id}
                      factura={f}
                      tipo={nombreTipo(f.tipoGastoId)}
                      color={tiposGasto.find((tg) => tg.id === f.tipoGastoId)?.color ?? null}
                      inquilinos={inquilinos}
                      liquidacion={nombreLiquidacion(f.liquidacionId)}
                      hoy={hoy}
                    />
                  ) : null,
                )}
              </ul>
            </>
          )}
        </section>
      )}
    </>
  );
}
