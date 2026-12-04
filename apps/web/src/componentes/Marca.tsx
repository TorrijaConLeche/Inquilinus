import estilos from "./marca.module.css";

/**
 * Logo provisional (docs/estilo.md, «Logo»): un cuadrado partido en tres franjas,
 * como una factura repartida, y el nombre. El símbolo es decorativo: el nombre va al lado.
 * Sin estado ni hooks, sirve en componentes de servidor y de cliente.
 */
export function Marca({ texto, grande = false }: { texto: string; grande?: boolean }) {
  return (
    <span className={grande ? `${estilos.marca} ${estilos.grande}` : estilos.marca}>
      <span className={estilos.simbolo} aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span>{texto}</span>
    </span>
  );
}
