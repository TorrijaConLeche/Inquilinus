import { useId } from "react";
import estilos from "./marca.module.css";

/**
 * El logo (docs/estilo.md, «Logo»): la casa repartida en tres franjas, como una factura
 * repartida, y el nombre. El símbolo es decorativo: el nombre va al lado.
 * Sin estado (useId sirve también en componentes de servidor). `compacta`: en pantallas
 * estrechas solo se ve el símbolo (el nombre sigue ahí para lectores de pantalla).
 */
export function Marca({ texto, grande = false, compacta = false }: { texto: string; grande?: boolean; compacta?: boolean }) {
  const clases = [estilos.marca, grande && estilos.grande, compacta && estilos.compacta].filter(Boolean).join(" ");
  return (
    <span className={clases}>
      <SimboloCasa className={estilos.simbolo} />
      <span className={estilos.nombre}>{texto}</span>
    </span>
  );
}

/** El símbolo solo, con los colores de reparto del tema. Cada uso lleva su propia máscara. */
export function SimboloCasa({ className }: { className?: string | undefined }) {
  // La máscara necesita un id único en la página; el de React lleva caracteres que url() no admite.
  const id = `casa-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <mask id={id}>
        {/* La casa: el polígono trazado con 4 de grosor y uniones redondas. */}
        <polygon points="20,6.5 35,18.5 35,34 5,34 5,18.5" fill="#fff" stroke="#fff" strokeWidth={4} strokeLinejoin="round" />
      </mask>
      <g mask={`url(#${id})`}>
        <rect className={estilos.franja3} width="12.2" height="40" />
        <rect className={estilos.franja1} x="14.2" width="15.8" height="40" />
        <rect className={estilos.franja2} x="32" width="8" height="40" />
      </g>
    </svg>
  );
}
