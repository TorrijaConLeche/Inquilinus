"use client";
import { useEffect, useId, useState, type ReactNode } from "react";
import estilos from "./plegable.module.css";

/**
 * Una fila que se despliega (spec 007, R16b; spec 009, R7 y R8): cerrada muestra su
 * título y un resumen; las acciones van fuera del botón, siempre a mano. Empieza
 * plegada salvo que la dirección apunte a su `id` (`#id`): entonces se abre y se ve.
 * El contenido sigue montado al plegarse, así no se pierde lo que se estaba escribiendo.
 */
export function Plegable({
  id,
  titulo,
  resumen,
  acciones,
  destacado = false,
  children,
}: {
  id?: string;
  titulo: ReactNode;
  resumen?: ReactNode;
  acciones?: ReactNode;
  /** Spec 009, R7: los pendientes de meses anteriores, con el borde del acento. */
  destacado?: boolean;
  children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const idContenido = useId();

  useEffect(() => {
    if (!id || window.location.hash !== `#${id}`) return;
    setAbierto(true);
    document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, [id]);

  return (
    <div id={id} className={destacado ? `${estilos.plegable} ${estilos.destacado}` : estilos.plegable}>
      <div className={estilos.cabecera}>
        <button
          type="button"
          className={estilos.boton}
          aria-expanded={abierto}
          aria-controls={idContenido}
          onClick={() => setAbierto((a) => !a)}
        >
          <span className={estilos.flecha} aria-hidden="true" />
          <span className={estilos.titulo}>{titulo}</span>
          {resumen !== undefined && <span className={estilos.resumen}>{resumen}</span>}
        </button>
        {acciones && <span className={estilos.acciones}>{acciones}</span>}
      </div>
      <div id={idContenido} className={estilos.contenido} hidden={!abierto}>
        {children}
      </div>
    </div>
  );
}
