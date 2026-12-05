import estilos from "./marca.module.css";

/**
 * Logo provisional (docs/estilo.md, «Logo»): un cuadrado partido en tres franjas,
 * como una factura repartida, y el nombre. El símbolo es decorativo: el nombre va al lado.
 * Sin estado ni hooks, sirve en componentes de servidor y de cliente. `compacta`: en pantallas
 * estrechas solo se ve el símbolo (el nombre sigue ahí para lectores de pantalla).
 */
export function Marca({ texto, grande = false, compacta = false }: { texto: string; grande?: boolean; compacta?: boolean }) {
  const clases = [estilos.marca, grande && estilos.grande, compacta && estilos.compacta].filter(Boolean).join(" ");
  return (
    <span className={clases}>
      <span className={estilos.simbolo} aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span className={estilos.nombre}>{texto}</span>
    </span>
  );
}
