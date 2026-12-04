import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { detalleDe, usuarioActual } from "../../../../../servidor/api";
import { ArchivarInmueble } from "../ArchivarInmueble";
import { DatosInmueble } from "../DatosInmueble";

export async function generateMetadata() {
  const t = await getTranslations("Pestanas");
  return { title: t("ajustes") };
}

/** Pestaña Ajustes (spec 007, R15): datos del inmueble, archivar y borrar. */
export default async function AjustesInmueble({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await usuarioActual();
  const detalle = usuario ? await detalleDe(usuario, (await params).id) : null;
  if (!detalle) notFound();
  const { inmueble } = detalle;

  return (
    <>
      <DatosInmueble inmueble={inmueble} />
      <ArchivarInmueble id={inmueble.id} nombre={inmueble.nombre} archivado={inmueble.archivado} />
    </>
  );
}
