import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Aviso } from "../../../../componentes/Aviso";
import formulario from "../../../../componentes/formulario.module.css";
import { inmuebleDe, usuarioActual } from "../../../../servidor/api";
import estilos from "../../privado.module.css";
import { Pestanas } from "./Pestanas";

/** Spec 007, R15: el nombre del inmueble y sus pestañas, comunes a todas sus pantallas. Lo ajeno, 404. */
export default async function LayoutInmueble({ params, children }: { params: Promise<{ id: string }>; children: ReactNode }) {
  const t = await getTranslations("Detalle");
  const usuario = await usuarioActual();
  const inmueble = usuario ? await inmuebleDe(usuario, (await params).id) : null;
  if (!inmueble) notFound();

  return (
    <>
      <p>
        <Link href="/inmuebles" className={formulario.enlace}>
          ← {t("volver")}
        </Link>
      </p>
      <h1 className={estilos.titulo}>{inmueble.nombre}</h1>
      <Pestanas inmuebleId={inmueble.id} />
      {inmueble.archivado && <Aviso tipo="info">{t("archivadoAviso")}</Aviso>}
      {children}
    </>
  );
}
