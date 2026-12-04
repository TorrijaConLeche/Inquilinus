import { mesEnMadrid } from "@inquilinus/api";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Aviso } from "../../../../componentes/Aviso";
import formulario from "../../../../componentes/formulario.module.css";
import { avisosPestanas } from "../../../../lib/detalle-inmueble";
import { inmuebleDe, panelDe, usuarioActual } from "../../../../servidor/api";
import estilos from "../../privado.module.css";
import { Pestanas } from "./Pestanas";

/**
 * Spec 007, R15 y R15b: el nombre del inmueble y sus pestañas, comunes a todas sus pantallas,
 * con los avisos de lo pendiente (los mismos datos que el panel, spec 009). Lo ajeno, 404.
 */
export default async function LayoutInmueble({ params, children }: { params: Promise<{ id: string }>; children: ReactNode }) {
  const t = await getTranslations("Detalle");
  const usuario = await usuarioActual();
  const id = (await params).id;
  const [inmueble, panel] = usuario ? await Promise.all([inmuebleDe(usuario, id), panelDe(usuario)]) : [null, null];
  if (!inmueble) notFound();
  const avisos = panel ? avisosPestanas(panel, inmueble.id, mesEnMadrid()) : { facturas: 0, cobros: 0 };

  return (
    <>
      <p>
        <Link href="/inmuebles" className={formulario.enlace}>
          ← {t("volver")}
        </Link>
      </p>
      <h1 className={estilos.titulo}>{inmueble.nombre}</h1>
      <Pestanas inmuebleId={inmueble.id} avisos={avisos} />
      {inmueble.archivado && <Aviso tipo="info">{t("archivadoAviso")}</Aviso>}
      {children}
    </>
  );
}
