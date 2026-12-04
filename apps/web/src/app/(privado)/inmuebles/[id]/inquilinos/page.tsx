import { hoyEnMadrid, mesEnMadrid } from "@inquilinus/api";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { detalleDe, usuarioActual } from "../../../../../servidor/api";
import { Habitaciones } from "../Habitaciones";
import { Inquilinos } from "../Inquilinos";

export async function generateMetadata() {
  const t = await getTranslations("Pestanas");
  return { title: t("inquilinos") };
}

/** Pestaña Inquilinos y habitaciones (spec 007, R15). */
export default async function InquilinosInmueble({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await usuarioActual();
  const detalle = usuario ? await detalleDe(usuario, (await params).id) : null;
  if (!detalle) notFound();
  const { inmueble, inquilinos } = detalle;

  return (
    <>
      <Inquilinos
        inmuebleId={inmueble.id}
        nombreInmueble={inmueble.nombre}
        inquilinos={inquilinos}
        habitaciones={inmueble.habitaciones}
        hoy={hoyEnMadrid()}
      />
      <Habitaciones inmuebleId={inmueble.id} habitaciones={inmueble.habitaciones} mesActual={mesEnMadrid()} />
    </>
  );
}
