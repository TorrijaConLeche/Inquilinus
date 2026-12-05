/**
 * Spec 010, R16e: un medidor de «Tu plan». Lo usado nunca pasa del límite en pantalla
 * (con 7 facturas leídas y límite 5 se ve «5 de 5»); `lleno` lo pinta en ámbar.
 */
export function usoDelPlan(usadas: number, limite: number): { usadas: number; limite: number; porcentaje: number; lleno: boolean } {
  const visibles = Math.max(0, Math.min(usadas, limite));
  return {
    usadas: visibles,
    limite,
    porcentaje: limite > 0 ? Math.round((visibles / limite) * 100) : 100,
    lleno: limite <= 0 || visibles >= limite,
  };
}
