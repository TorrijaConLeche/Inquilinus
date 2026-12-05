// Meses y fechas de negocio en pantalla, según el idioma. Las fechas son días
// naturales (`YYYY-MM-DD`) sin zona horaria: se formatean en UTC para que no
// cambie el día.

const localeDe = (idioma: string) => (idioma === "en" ? "en-GB" : "es-ES");

/** `2027-01` → «enero de 2027» / «January 2027». */
export function formatoMes(mes: string, idioma: string): string {
  const [anio, numero] = mes.split("-").map(Number);
  return new Intl.DateTimeFormat(localeDe(idioma), { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(anio!, numero! - 1, 1)),
  );
}

/** `2026-12` → «diciembre» / «December», sin año. */
export function formatoNombreMes(mes: string, idioma: string): string {
  const [anio, numero] = mes.split("-").map(Number);
  return new Intl.DateTimeFormat(localeDe(idioma), { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(anio!, numero! - 1, 1)),
  );
}

/** `2026-10-15` → «15 oct 2026» / «15 Oct 2026». */
export function formatoFecha(fecha: string, idioma: string): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return new Intl.DateTimeFormat(localeDe(idioma), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(anio!, mes! - 1, dia!)),
  );
}

/** `2026-09-15` → «15 sept» / «15 Sept» (el timeline, sin año). */
export function formatoDiaMes(fecha: string, idioma: string): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return new Intl.DateTimeFormat(localeDe(idioma), { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(anio!, mes! - 1, dia!)),
  );
}

/** `2026-09-01` → «sept» / «Sept». */
export function formatoMesCorto(fecha: string, idioma: string): string {
  const [anio, mes] = fecha.split("-").map(Number);
  return new Intl.DateTimeFormat(localeDe(idioma), { month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(anio!, mes! - 1, 1)),
  );
}

/** `2026-12` y +1 → `2027-01`. Para moverse de mes en mes. */
export function mesVecino(mes: string, desplazamiento: number): string {
  const [anio, numero] = mes.split("-").map(Number);
  const total = anio! * 12 + (numero! - 1) + desplazamiento;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** ¿Tiene forma de mes válido (`YYYY-MM`, 01–12)? */
export function esMes(texto: string | undefined): texto is string {
  return typeof texto === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(texto);
}
