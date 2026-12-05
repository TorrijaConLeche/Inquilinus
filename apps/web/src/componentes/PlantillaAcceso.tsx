import type { ReactNode } from "react";
import type { EnlacePublico } from "../lib/portada";
import estilos from "./acceso.module.css";
import { CabeceraPublica, PiePublico } from "./CabeceraPublica";

/**
 * Registro, acceso, recuperación y nueva contraseña (spec 008, R4b): la cabecera y el
 * pie públicos y el formulario en una columna. `lateral` va al lado (debajo en el móvil).
 */
export function PlantillaAcceso({
  titulo,
  subtitulo,
  actual,
  lateral,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  actual?: EnlacePublico;
  lateral?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={estilos.pagina}>
      <CabeceraPublica {...(actual ? { actual } : {})} />
      <main className={estilos.principal} data-con-lateral={lateral ? "" : undefined}>
        <section className={estilos.columna} aria-labelledby="titulo-acceso">
          <h1 id="titulo-acceso" className={estilos.titulo}>
            {titulo}
          </h1>
          {subtitulo && <p className={estilos.subtitulo}>{subtitulo}</p>}
          {children}
        </section>
        {lateral}
      </main>
      <PiePublico />
    </div>
  );
}
