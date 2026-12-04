import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { detalleDe, usuarioActual } from "../../../../../servidor/api";
import { TiposGasto } from "../TiposGasto";

export async function generateMetadata() {
  const t = await getTranslations("Pestanas");
  return { title: t("gastos") };
}

/** Pestaña Gastos (spec 007, R15): los tipos de gasto que se reparten. */
export default async function GastosInmueble({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await usuarioActual();
  const detalle = usuario ? await detalleDe(usuario, (await params).id) : null;
  if (!detalle) notFound();

  return <TiposGasto inmuebleId={detalle.inmueble.id} tiposGasto={detalle.tiposGasto} />;
}
