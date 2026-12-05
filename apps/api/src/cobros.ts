// Cobros de alquiler (spec 005): listar, generar a mano, añadir, editar,
// mover, quitar, restaurar y marcar pagado. Las funciones reciben un inmueble
// que ya se ha comprobado que es del usuario; aquí todo se filtra además por él.
import type { Cobro, CobrosDelMes, DesgloseAlquiler, EdicionCobro, NuevoCobro, ParteGasto } from "@inquilinus/contracts";
import {
  calcularAlquilerMes,
  cobroManual,
  cobrosAGenerarHoy,
  cobrosQueFaltan,
  diaDelMes,
  ErrorValidacion,
  fechaEnMes,
  habitacionesDelMes,
  importesEditados,
  inquilinosConCobroDesactualizado,
  mesDe,
  recalcularPideConfirmacion,
  validarFecha,
  validarFechaPago,
  validarMesGenerable,
  type EntradaCobros,
  repartosDistintos,
  type ResultadoAlquilerMes,
  type ResultadoRepartoSuministro,
  vaciosDelMes,
} from "@inquilinus/domain";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import type { ConexionBd } from "./bd/cliente.ts";
import * as t from "./bd/esquema.ts";
import { actividadCobro, conceptoParte, registrar } from "./actividad.ts";
import { ErrorPeticion } from "./errores.ts";
import { listarLiquidaciones } from "./liquidaciones.ts";
import { calcularReparto, pagarPartesDelMes, partesDeGastos, repartosVigilados, sinOcuparDelMes } from "./repartos.ts";

type FilaCobro = typeof t.cobroAlquiler.$inferSelect;

function aCobro(fila: FilaCobro): Cobro {
  return {
    id: fila.id,
    inquilinoId: fila.inquilinoId,
    mes: fila.mes,
    renta: fila.renta,
    recargoVacios: fila.recargoVacios,
    importe: fila.importe,
    fechaCobro: fila.fechaCobro,
    origen: fila.origen,
    editado: fila.editado,
    desactualizado: fila.desactualizado,
    quitado: fila.quitadoEn !== null,
    pagadoEn: fila.pagadoEn,
  };
}

/** Inquilinos del inmueble, para filtrar sus cobros. */
const inquilinosDe = (bd: ConexionBd, inmuebleId: string) =>
  bd.select({ id: t.inquilino.id }).from(t.inquilino).where(eq(t.inquilino.inmuebleId, inmuebleId));

/** R11: sin los quitados, salvo que se pidan. Ordenados por fecha de cobro. */
export async function listarCobros(
  bd: ConexionBd,
  inmuebleId: string,
  opciones: { mes?: string | undefined; quitados: boolean },
): Promise<Cobro[]> {
  const filas = await bd
    .select()
    .from(t.cobroAlquiler)
    .where(
      and(
        inArray(t.cobroAlquiler.inquilinoId, inquilinosDe(bd, inmuebleId)),
        ...(opciones.mes ? [eq(t.cobroAlquiler.mes, opciones.mes)] : []),
        ...(opciones.quitados ? [] : [isNull(t.cobroAlquiler.quitadoEn)]),
      ),
    )
    .orderBy(asc(t.cobroAlquiler.fechaCobro), asc(t.cobroAlquiler.creadoEn));
  return filas.map(aCobro);
}

/** Todo lo que hace falta para calcular cualquier mes del inmueble (spec 002), en una sola lectura. */
async function datosDelInmueble(bd: ConexionBd, inmuebleId: string) {
  const [inmueble] = await bd
    .select({ modalidad: t.inmueble.modalidad, mesesParciales: t.inmueble.mesesParciales, diaCobro: t.inmueble.diaCobro })
    .from(t.inmueble)
    .where(eq(t.inmueble.id, inmuebleId));
  const [habitaciones, ocupaciones] = await Promise.all([
    bd.select({ id: t.habitacion.id, archivada: t.habitacion.archivada }).from(t.habitacion).where(eq(t.habitacion.inmuebleId, inmuebleId)),
    bd
      .select({
        habitacionId: t.ocupacion.habitacionId,
        inquilinoId: t.ocupacion.inquilinoId,
        entrada: t.ocupacion.entrada,
        salida: t.ocupacion.salida,
      })
      .from(t.ocupacion)
      .where(eq(t.ocupacion.inmuebleId, inmuebleId)),
  ]);
  const precios =
    habitaciones.length === 0
      ? []
      : await bd
          .select()
          .from(t.precioHabitacion)
          .where(inArray(t.precioHabitacion.habitacionId, habitaciones.map((h) => h.id)));
  return {
    inmueble: inmueble!,
    habitaciones: habitaciones.map((h) => ({ ...h, historialPrecios: precios.filter((p) => p.habitacionId === h.id) })),
    ocupaciones,
  };
}

type DatosInmueble = Awaited<ReturnType<typeof datosDelInmueble>>;

/**
 * Entrada del cálculo de un mes con las habitaciones que existían ese mes
 * (R5b). Las estancias de habitaciones que no entran no tocan ese mes y se dejan fuera.
 */
function entradaParaMes(datos: DatosInmueble, mes: string): Omit<EntradaCobros, "existentes"> {
  const delMes = habitacionesDelMes(mes, datos.habitaciones, datos.ocupaciones);
  const ids = new Set(delMes.map((h) => h.id));
  return {
    modalidad: datos.inmueble.modalidad,
    mesesParciales: datos.inmueble.mesesParciales,
    diaCobro: datos.inmueble.diaCobro,
    habitaciones: delMes,
    ocupaciones: datos.ocupaciones.filter((o) => ids.has(o.habitacionId)),
  };
}

async function entradaDelMes(bd: ConexionBd, inmuebleId: string, mes: string): Promise<Omit<EntradaCobros, "existentes">> {
  return entradaParaMes(await datosDelInmueble(bd, inmuebleId), mes);
}

/** Cobros que ya existen en un mes, incluidos los quitados (R4 y R11). */
async function existentesDelMes(bd: ConexionBd, inmuebleId: string, mes: string) {
  return bd
    .select({ inquilinoId: t.cobroAlquiler.inquilinoId, mes: t.cobroAlquiler.mes })
    .from(t.cobroAlquiler)
    .where(and(inArray(t.cobroAlquiler.inquilinoId, inquilinosDe(bd, inmuebleId)), eq(t.cobroAlquiler.mes, mes)));
}

/** R5: genera a mano los cobros que falten de un mes (no futuro). Devuelve los creados. */
export async function generarCobros(bd: ConexionBd, inmuebleId: string, mes: string, mesActual: string): Promise<Cobro[]> {
  validarMesGenerable(mes, mesActual);
  const [entrada, existentes] = await Promise.all([entradaDelMes(bd, inmuebleId, mes), existentesDelMes(bd, inmuebleId, mes)]);
  const nuevos = cobrosQueFaltan(mes, { ...entrada, existentes });
  if (nuevos.length === 0) return [];
  // R4: si otro proceso los creó a la vez, el índice único (inquilino, mes) evita el duplicado.
  const filas = await bd
    .insert(t.cobroAlquiler)
    .values(nuevos.map((c) => ({ ...c, origen: "manual" as const })))
    .onConflictDoNothing()
    .returning();
  // Spec 012: cada cobro generado queda en el histórico.
  await registrar(bd, ...filas.map((c) => actividadCobro(inmuebleId, "cobro_generado", c, { origen: "manual" })));
  return filas.map(aCobro);
}

/**
 * R10 y R10b: añade a mano el cobro de un inquilino en un mes que no lo tiene.
 * Si vivió allí ese mes, se proponen los importes calculados; si no, la renta es obligatoria.
 * Devuelve null si el inquilino no es de este inmueble.
 */
export async function crearCobro(bd: ConexionBd, inmuebleId: string, nuevo: NuevoCobro): Promise<Cobro | null> {
  const [inquilino] = await bd
    .select({ anonimizado: t.inquilino.anonimizado })
    .from(t.inquilino)
    .where(and(eq(t.inquilino.id, nuevo.inquilinoId), eq(t.inquilino.inmuebleId, inmuebleId)));
  if (!inquilino) return null;
  if (inquilino.anonimizado) throw new ErrorPeticion("INQUILINO_ANONIMIZADO");
  const [existente] = await bd
    .select({ id: t.cobroAlquiler.id })
    .from(t.cobroAlquiler)
    .where(and(eq(t.cobroAlquiler.inquilinoId, nuevo.inquilinoId), eq(t.cobroAlquiler.mes, nuevo.mes)));
  // R4 y R11: también si está quitado; entonces se restaura.
  if (existente) throw new ErrorPeticion("COBRO_EXISTENTE");

  let calculado: { renta: number; recargoVacios: number } | null = null;
  let diaCobro: number;
  try {
    const entrada = await entradaDelMes(bd, inmuebleId, nuevo.mes);
    diaCobro = entrada.diaCobro;
    calculado = calcularAlquilerMes({ ...entrada, mes: nuevo.mes }).lineas.find((l) => l.inquilinoId === nuevo.inquilinoId) ?? null;
  } catch (error) {
    // Sin poder calcular el mes (habitación sin precio), vale si se indica la renta.
    if (nuevo.renta === undefined) throw error;
    const [inmueble] = await bd.select({ diaCobro: t.inmueble.diaCobro }).from(t.inmueble).where(eq(t.inmueble.id, inmuebleId));
    diaCobro = inmueble!.diaCobro;
  }

  const importes = cobroManual(calculado, { renta: nuevo.renta, recargoVacios: nuevo.recargoVacios });
  // Dos peticiones a la vez (doble clic): el índice único (inquilino, mes) para la segunda.
  const [fila] = await bd
    .insert(t.cobroAlquiler)
    .values({
      inquilinoId: nuevo.inquilinoId,
      mes: nuevo.mes,
      renta: importes.renta,
      recargoVacios: importes.recargoVacios,
      importe: importes.importe,
      fechaCobro: nuevo.fechaCobro ? validarFecha(nuevo.fechaCobro) : fechaEnMes(nuevo.mes, diaCobro),
      origen: "manual",
      editado: importes.editado,
    })
    .onConflictDoNothing()
    .returning();
  if (!fila) throw new ErrorPeticion("COBRO_EXISTENTE");
  await registrar(bd, actividadCobro(inmuebleId, "cobro_generado", fila, { origen: "manual" }));
  return aCobro(fila);
}

/**
 * R7, R10 y R11: cambiar renta, recargo o fecha (queda editado si algo cambia),
 * quitar o restaurar, y marcar pagado (fecha no posterior a hoy) o pendiente.
 * Devuelve null si el cobro no es de este inmueble.
 */
export async function editarCobro(
  bd: ConexionBd,
  inmuebleId: string,
  cobroId: string,
  edicion: EdicionCobro,
  hoy: string,
): Promise<Cobro | null> {
  const [actual] = await bd
    .select()
    .from(t.cobroAlquiler)
    .where(and(eq(t.cobroAlquiler.id, cobroId), inArray(t.cobroAlquiler.inquilinoId, inquilinosDe(bd, inmuebleId))));
  if (!actual) return null;

  const cambios: Partial<typeof t.cobroAlquiler.$inferInsert> = {};
  if (edicion.renta !== undefined || edicion.recargoVacios !== undefined) {
    const importes = importesEditados(edicion.renta ?? actual.renta, edicion.recargoVacios ?? actual.recargoVacios);
    if (importes.renta !== actual.renta || importes.recargoVacios !== actual.recargoVacios) {
      Object.assign(cambios, importes, { editado: true });
    }
  }
  if (edicion.fechaCobro !== undefined) {
    const fecha = validarFecha(edicion.fechaCobro);
    if (fecha !== actual.fechaCobro) Object.assign(cambios, { fechaCobro: fecha, editado: true });
  }
  if (edicion.quitado !== undefined && edicion.quitado !== (actual.quitadoEn !== null)) {
    cambios.quitadoEn = edicion.quitado ? new Date() : null;
  }
  if (edicion.pagadoEn !== undefined) {
    cambios.pagadoEn = edicion.pagadoEn === null ? null : validarFechaPago(validarFecha(edicion.pagadoEn), hoy);
  }

  if (Object.keys(cambios).length === 0) return aCobro(actual);
  const [fila] = await bd
    .update(t.cobroAlquiler)
    .set({ ...cambios, actualizadoEn: new Date() })
    .where(eq(t.cobroAlquiler.id, cobroId))
    .returning();
  // Spec 012: cada cambio, con el valor anterior y el nuevo (R4).
  const nuevo = fila!;
  await registrar(
    bd,
    ...[
      nuevo.importe !== actual.importe
        ? actividadCobro(inmuebleId, "cobro_editado", nuevo, { antes: actual.importe, despues: nuevo.importe })
        : null,
      nuevo.fechaCobro !== actual.fechaCobro
        ? actividadCobro(inmuebleId, "cobro_movido", nuevo, { fechaAntes: actual.fechaCobro, fechaDespues: nuevo.fechaCobro })
        : null,
      (nuevo.quitadoEn !== null) !== (actual.quitadoEn !== null)
        ? actividadCobro(inmuebleId, nuevo.quitadoEn ? "cobro_quitado" : "cobro_restaurado", nuevo)
        : null,
      nuevo.pagadoEn !== actual.pagadoEn
        ? nuevo.pagadoEn
          ? actividadCobro(inmuebleId, "cobro_pagado", nuevo, { fecha: nuevo.pagadoEn })
          : actividadCobro(inmuebleId, "cobro_desmarcado", nuevo)
        : null,
    ].filter((a) => a !== null),
  );
  return aCobro(nuevo);
}

// --- Proceso diario (R2, R2b, R3, R8, R8b) -----------------------------------

export interface ResumenProcesoDiario {
  inmuebles: number;
  creados: number;
  /** Solo el código de cada fallo: nunca datos del inmueble ni de sus inquilinos. */
  fallos: string[];
}

/**
 * Crea, en cada inmueble activo cuyo día de cobro de este mes ya ha llegado,
 * los cobros del mes en curso que falten (origen `auto`). Los archivados y
 * bloqueados no generan (R2b). Un inmueble que falla no para a los demás.
 */
export async function generarCobrosDelDia(bd: ConexionBd, hoy: string): Promise<ResumenProcesoDiario> {
  const mes = mesDe(hoy);
  const inmuebles = await bd
    .select({ id: t.inmueble.id, diaCobro: t.inmueble.diaCobro })
    .from(t.inmueble)
    .where(and(eq(t.inmueble.archivado, false), eq(t.inmueble.bloqueado, false)));
  const resumen: ResumenProcesoDiario = { inmuebles: inmuebles.length, creados: 0, fallos: [] };

  for (const inmueble of inmuebles) {
    // R2 y R8: hasta que llega el día de cobro de este mes no hay nada que hacer.
    if (diaDelMes(hoy) < inmueble.diaCobro) continue;
    try {
      const [entrada, existentes] = await Promise.all([
        entradaDelMes(bd, inmueble.id, mes),
        existentesDelMes(bd, inmueble.id, mes),
      ]);
      const nuevos = cobrosAGenerarHoy(hoy, { ...entrada, existentes });
      if (nuevos.length === 0) continue;
      const filas = await bd
        .insert(t.cobroAlquiler)
        .values(nuevos.map((c) => ({ ...c, origen: "auto" as const })))
        .onConflictDoNothing()
        .returning();
      resumen.creados += filas.length;
      await registrar(bd, ...filas.map((c) => actividadCobro(inmueble.id, "cobro_generado", c, { origen: "auto" })));
    } catch (error) {
      resumen.fallos.push(error instanceof ErrorValidacion ? error.codigo : error instanceof Error ? error.name : "DESCONOCIDO");
    }
  }
  return resumen;
}

// --- Desactualizados y recálculo (R6, R6b) ------------------------------------

/** Cálculo de cada mes; null si ese mes no se puede calcular (por ejemplo, una habitación ocupada sin precio). */
function calculosDeMeses(datos: DatosInmueble, meses: string[]): Map<string, ResultadoAlquilerMes | null> {
  const calculos = new Map<string, ResultadoAlquilerMes | null>();
  for (const mes of meses) {
    try {
      calculos.set(mes, calcularAlquilerMes({ ...entradaParaMes(datos, mes), mes }));
    } catch (error) {
      if (!(error instanceof ErrorValidacion)) throw error;
      calculos.set(mes, null);
    }
  }
  return calculos;
}

/** El reparto de una factura con unas estancias; null si no se puede calcular. */
function repartoSeguro(
  factura: { periodoInicio: string | null; periodoFin: string | null; importeTotal: number | null },
  ocupaciones: Parameters<typeof calcularReparto>[1],
): ResultadoRepartoSuministro | null {
  if (!factura.periodoInicio || !factura.periodoFin || factura.importeTotal === null) return null;
  try {
    return calcularReparto(
      { periodoInicio: factura.periodoInicio, periodoFin: factura.periodoFin, importeTotal: factura.importeTotal },
      ocupaciones,
    );
  } catch (error) {
    if (!(error instanceof ErrorValidacion)) throw error;
    return null;
  }
}

/**
 * R6: hace un cambio en el inmueble y marca como desactualizados los cobros
 * (no quitados) cuyo cálculo sale distinto después. Compara cálculo con
 * cálculo, no con lo guardado, así que lo editado a mano solo se marca si
 * cambia su cálculo. Si el cambio falla, no se marca nada.
 */
export async function vigilarCalculos<T>(bd: ConexionBd, inmuebleId: string, cambio: () => Promise<T>): Promise<T> {
  const [cobros, repartos] = await Promise.all([
    bd
      .select({ mes: t.cobroAlquiler.mes, inquilinoId: t.cobroAlquiler.inquilinoId })
      .from(t.cobroAlquiler)
      .where(and(inArray(t.cobroAlquiler.inquilinoId, inquilinosDe(bd, inmuebleId)), isNull(t.cobroAlquiler.quitadoEn))),
    repartosVigilados(bd, inmuebleId),
  ]);
  if (cobros.length === 0 && repartos.length === 0) return cambio();

  const meses = [...new Set(cobros.map((c) => c.mes))];
  const datosAntes = await datosDelInmueble(bd, inmuebleId);
  const antes = calculosDeMeses(datosAntes, meses);
  const repartosAntes = repartos.map((r) => repartoSeguro(r, datosAntes.ocupaciones));
  const resultado = await cambio();
  const datosDespues = await datosDelInmueble(bd, inmuebleId);
  const despues = calculosDeMeses(datosDespues, meses);

  // Spec 001, R13: los repartos cuyo cálculo sale distinto quedan desactualizados.
  const repartosCambiados = repartos.filter((r, n) => {
    const a = repartosAntes[n] ?? null;
    const d = repartoSeguro(r, datosDespues.ocupaciones);
    return a && d ? repartosDistintos(a, d) : a !== d;
  });
  if (repartosCambiados.length > 0) {
    await bd
      .update(t.reparto)
      .set({ desactualizado: true, actualizadoEn: new Date() })
      .where(inArray(t.reparto.id, repartosCambiados.map((r) => r.repartoId)));
  }

  for (const mes of meses) {
    const a = antes.get(mes) ?? null;
    const d = despues.get(mes) ?? null;
    const conCobro = cobros.filter((c) => c.mes === mes).map((c) => c.inquilinoId);
    // Si un lado no se puede calcular y el otro sí, todo el mes ha cambiado.
    const cambiados = a && d ? inquilinosConCobroDesactualizado(a, d) : a === d ? [] : conCobro;
    const marcar = cambiados.filter((id) => conCobro.includes(id));
    if (marcar.length === 0) continue;
    await bd
      .update(t.cobroAlquiler)
      .set({ desactualizado: true, actualizadoEn: new Date() })
      .where(
        and(eq(t.cobroAlquiler.mes, mes), inArray(t.cobroAlquiler.inquilinoId, marcar), isNull(t.cobroAlquiler.quitadoEn)),
      );
  }
  return resultado;
}

/**
 * R6 y R6b: pone los importes del cálculo actual. Con el cobro pagado o
 * editado pide confirmación; conserva una fecha movida (y sigue editado); si
 * el inquilino ya no vivió allí ese mes, no se recalcula. Devuelve null si el
 * cobro no es de este inmueble.
 */
export async function recalcularCobro(
  bd: ConexionBd,
  inmuebleId: string,
  cobroId: string,
  confirmado: boolean,
): Promise<Cobro | null> {
  const [actual] = await bd
    .select()
    .from(t.cobroAlquiler)
    .where(and(eq(t.cobroAlquiler.id, cobroId), inArray(t.cobroAlquiler.inquilinoId, inquilinosDe(bd, inmuebleId))));
  if (!actual) return null;
  if (recalcularPideConfirmacion(actual) && !confirmado) throw new ErrorPeticion("CONFIRMACION_NECESARIA");

  const datos = await datosDelInmueble(bd, inmuebleId);
  const linea = calcularAlquilerMes({ ...entradaParaMes(datos, actual.mes), mes: actual.mes }).lineas.find(
    (l) => l.inquilinoId === actual.inquilinoId,
  );
  if (!linea) throw new ErrorPeticion("SIN_ESTANCIA_EN_EL_MES");

  const movido = actual.fechaCobro !== fechaEnMes(actual.mes, datos.inmueble.diaCobro);
  const [fila] = await bd
    .update(t.cobroAlquiler)
    .set({
      renta: linea.renta,
      recargoVacios: linea.recargoVacios,
      importe: linea.importe,
      desactualizado: false,
      editado: movido,
      actualizadoEn: new Date(),
    })
    .where(eq(t.cobroAlquiler.id, cobroId))
    .returning();
  if (fila!.importe !== actual.importe) {
    await registrar(bd, actividadCobro(inmuebleId, "cobro_recalculado", fila!, { antes: actual.importe, despues: fila!.importe }));
  }
  return aCobro(fila!);
}

// --- Pantalla de cobros del inmueble (spec 009, R6–R12) -----------------------

/**
 * Todo lo de un mes: sus cobros, los quitados (para restaurarlos), los
 * pendientes de meses anteriores al mes en curso (sin repetir el elegido) y
 * lo que asume la propietaria por vacíos (null si el mes no se puede calcular).
 */
export async function cobrosDelMes(
  bd: ConexionBd,
  inmuebleId: string,
  mes: string,
  mesActual: string,
): Promise<CobrosDelMes> {
  const [todos, datos, partes, sinOcuparSueltas, liquidaciones] = await Promise.all([
    listarCobros(bd, inmuebleId, { quitados: true }),
    datosDelInmueble(bd, inmuebleId),
    partesDeGastos(bd, [inmuebleId]),
    sinOcuparDelMes(bd, inmuebleId, mes),
    listarLiquidaciones(bd, inmuebleId),
  ]);
  // Las partes de facturas en una liquidación van agrupadas en ella (spec 011, R13).
  const sinInmueble = partes.filter((p) => p.liquidacionId === null).map(({ inmuebleId: _, ...p }) => p);
  let asumePropietario: number | null = null;
  try {
    asumePropietario = calcularAlquilerMes({ ...entradaParaMes(datos, mes), mes }).propietario;
  } catch (error) {
    if (!(error instanceof ErrorValidacion)) throw error;
  }
  return {
    mes,
    cobros: todos.filter((c) => c.mes === mes && !c.quitado),
    quitados: todos.filter((c) => c.mes === mes && c.quitado),
    atrasados: todos
      .filter((c) => c.mes < mesActual && c.mes !== mes && !c.quitado && c.pagadoEn === null)
      .sort((a, b) => (a.mes === b.mes ? 0 : a.mes < b.mes ? -1 : 1)),
    asumePropietario,
    // Spec 009, R8: las partes de gastos van con el mes en que se repartió la factura.
    gastos: sinInmueble.filter((p) => p.mes === mes),
    gastosAtrasados: sinInmueble
      .filter((p) => p.mes < mesActual && p.mes !== mes && p.pagadoEn === null)
      .sort((a, b) => (a.mes === b.mes ? 0 : a.mes < b.mes ? -1 : 1)),
    // Lo sin ocupar de las sueltas repartidas en el mes y de las liquidaciones del mes (spec 011, R11).
    asumePropietarioGastos: liquidaciones.filter((l) => l.mes === mes).reduce((s, l) => s + l.sinOcupar, sinOcuparSueltas),
    liquidaciones: liquidaciones.filter((l) => l.mes === mes),
    liquidacionesAtrasadas: liquidaciones.filter(
      (l) => l.mes < mesActual && l.mes !== mes && l.inquilinos.some((q) => q.pendiente > 0),
    ),
  };
}

/**
 * Spec 009, R10: marca como pagados (por defecto hoy) los cobros pendientes
 * del inquilino en ese mes. Devuelve los marcados, para poder deshacerlo.
 * Devuelve null si el inquilino no es de este inmueble.
 */
export async function pagarTodo(
  bd: ConexionBd,
  inmuebleId: string,
  pago: { inquilinoId: string; mes: string; fecha?: string | undefined },
  hoy: string,
): Promise<{ marcados: Cobro[]; partes: ParteGasto[] } | null> {
  const [inquilino] = await bd
    .select({ id: t.inquilino.id })
    .from(t.inquilino)
    .where(and(eq(t.inquilino.id, pago.inquilinoId), eq(t.inquilino.inmuebleId, inmuebleId)));
  if (!inquilino) return null;
  const fecha = validarFechaPago(validarFecha(pago.fecha ?? hoy), hoy);
  const filas = await bd
    .update(t.cobroAlquiler)
    .set({ pagadoEn: fecha, actualizadoEn: new Date() })
    .where(
      and(
        eq(t.cobroAlquiler.inquilinoId, pago.inquilinoId),
        eq(t.cobroAlquiler.mes, pago.mes),
        isNull(t.cobroAlquiler.pagadoEn),
        isNull(t.cobroAlquiler.quitadoEn),
      ),
    )
    .returning();
  // Y sus partes de gastos de ese mes (spec 009, R10).
  const partes = await pagarPartesDelMes(bd, inmuebleId, pago.inquilinoId, pago.mes, fecha);
  if (filas.length + partes.length > 0) {
    await registrar(bd, {
      inmuebleId,
      tipo: "todo_pagado",
      inquilinoId: pago.inquilinoId,
      detalle: {
        mes: pago.mes,
        fecha,
        importe: filas.reduce((s, c) => s + c.importe, 0) + partes.reduce((s, p) => s + p.importe, 0),
        conceptos: [
          ...filas.map((c) => ({ tipo: "cobro" as const, id: c.id, inquilinoId: c.inquilinoId, importe: c.importe })),
          ...partes.map(conceptoParte),
        ],
      },
    });
  }
  return { marcados: filas.map(aCobro), partes };
}

/**
 * Spec 006, R11: el desglose de un mes de alquiler del inmueble. Cada cobro
 * guardado (no quitado) y lo que sale hoy del cálculo, con los días vacíos.
 */
export async function desgloseAlquiler(bd: ConexionBd, inmuebleId: string, mes: string): Promise<DesgloseAlquiler> {
  const [datos, cobros, habitaciones] = await Promise.all([
    datosDelInmueble(bd, inmuebleId),
    listarCobros(bd, inmuebleId, { mes, quitados: false }),
    bd.select({ id: t.habitacion.id, nombre: t.habitacion.nombre }).from(t.habitacion).where(eq(t.habitacion.inmuebleId, inmuebleId)),
  ]);
  const entrada = { ...entradaParaMes(datos, mes), mes };
  let calculo: ResultadoAlquilerMes | null = null;
  try {
    calculo = calcularAlquilerMes(entrada);
  } catch (e) {
    // Sin precio para el mes: se enseña lo guardado sin cálculo.
    if (!(e instanceof ErrorValidacion)) throw e;
  }
  const inicio = `${mes}-01`;
  const fin = fechaEnMes(mes, 31);
  const habitacionesDe = (inquilinoId: string) => [
    ...new Set(
      datos.ocupaciones
        .filter((o) => o.inquilinoId === inquilinoId && o.entrada <= fin && (o.salida === null || o.salida >= inicio))
        .map((o) => o.habitacionId),
    ),
  ];
  const ids = [...new Set([...(calculo?.lineas.map((l) => l.inquilinoId) ?? []), ...cobros.map((c) => c.inquilinoId)])];
  return {
    mes,
    habitaciones,
    lineas: ids.map((inquilinoId) => {
      const linea = calculo?.lineas.find((l) => l.inquilinoId === inquilinoId);
      return {
        inquilinoId,
        habitacionIds: habitacionesDe(inquilinoId),
        cobro: cobros.find((c) => c.inquilinoId === inquilinoId) ?? null,
        calculado: linea ? { renta: linea.renta, recargoVacios: linea.recargoVacios, importe: linea.importe } : null,
      };
    }),
    vacios: calculo ? vaciosDelMes(entrada) : [],
    propietario: calculo?.propietario ?? null,
  };
}
