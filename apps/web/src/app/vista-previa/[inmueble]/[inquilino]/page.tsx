import { hoyEnMadrid } from "@inquilinus/api";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { usuarioActual, vistaPreviaDe } from "../../../../servidor/api";
import { VistaPublica } from "../../../i/[token]/VistaPublica";
import estilos from "./previa.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("VistaPrevia");
  return { title: t("titulo"), robots: { index: false, follow: false } };
}

/**
 * Spec 004, R2f: la vista del inquilino para su propietaria, sin enlace, con una franja
 * arriba que dice que es una vista previa y lleva de vuelta a la ficha.
 */
export default async function VistaPrevia({ params }: { params: Promise<{ inmueble: string; inquilino: string }> }) {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/acceso");
  const { inmueble, inquilino } = await params;
  const vista = await vistaPreviaDe(usuario, inmueble, inquilino);
  if (!vista) notFound();
  const t = await getTranslations("VistaPrevia");
  const nombre = vista.inquilino.nombre;
  return (
    <>
      <div className={estilos.franja} role="note">
        <span>{t("franja", { nombre })}</span>
        <Link href={`/inmuebles/${inmueble}/inquilinos`} className={estilos.volver}>
          {t("volver")}
        </Link>
      </div>
      <VistaPublica vista={vista} rutaPdf={`/api/inmuebles/${inmueble}/facturas`} hoy={hoyEnMadrid()} />
    </>
  );
}
