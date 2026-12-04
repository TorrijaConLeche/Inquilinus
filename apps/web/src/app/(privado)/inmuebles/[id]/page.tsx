import { hoyEnMadrid } from "@inquilinus/api";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Aviso } from "../../../../componentes/Aviso";
import { detalleDe, historicoDe, timelineDe, usuarioActual } from "../../../../servidor/api";
import { TimelinePropietario } from "./TimelinePropietario";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await usuarioActual();
  const detalle = usuario ? await detalleDe(usuario, (await params).id) : null;
  const t = await getTranslations("Inmuebles");
  return { title: detalle?.inmueble.nombre ?? t("titulo") };
}

/** Pestaña Resumen del inmueble (spec 007, R15): el timeline y las últimas actividades (spec 006 y 012). */
export default async function ResumenInmueble({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creado?: string }>;
}) {
  const t = await getTranslations("Detalle");
  const usuario = await usuarioActual();
  const id = (await params).id;
  const [detalle, timeline, historico] = usuario
    ? await Promise.all([detalleDe(usuario, id), timelineDe(usuario, id), historicoDe(usuario, id)])
    : [null, null, null];
  if (!detalle || !timeline || !historico) notFound();
  const { inmueble } = detalle;
  const { creado } = await searchParams;

  return (
    <>
      {creado === "1" && <Aviso tipo="exito">{t("creado")}</Aviso>}
      {/* Spec 006: la pieza central de la transparencia. */}
      <TimelinePropietario
        inmuebleId={inmueble.id}
        datos={timeline}
        habitaciones={inmueble.habitaciones.map((h) => ({ id: h.id, nombre: h.nombre }))}
        ultimas={historico.actividades.slice(0, 5)}
        hoy={hoyEnMadrid()}
      />
    </>
  );
}
