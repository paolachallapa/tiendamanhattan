"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";
import { MontoCategoria, PlanillaSnapshot } from "../planilla/types";
import {
  normalizarCategorias,
  guardarSnapshotLocal,
} from "../planilla/utils/planillaSnapshot";
import {
  ItemInventarioPlanilla,
  obtenerInventarioPlanilla,
} from "../planilla/utils/inventarioPlanilla";
import { cerrarPlanillaAbiertaEnSupabase } from "../planilla/utils/estadoPlanillaSupabase";

export interface ResumenUsuarioPlanilla {
  usuario_id: string;
  nombre: string;
  turnos: any[];
  cantidad_turnos: number;
  total_aperturas: number;
  total_ventas_directas: number;
  total_creditos_cobrados: number;
  total_ventas: number;
  total_efectivo: number;
  total_qr: number;
  total_compras: number;
  total_esperado_caja: number;
  total_declarado_cierre: number;
  diferencia_caja: number;
  pago_por_turno: number;
  bonos: number;
  descuentos: number;
}

export type PlanillaSnapshotExtendido = PlanillaSnapshot & {
  inventario?: ItemInventarioPlanilla[];
  cerradoPorNombre?: string;
};

function canonizarCategoriaPeriodo(raw?: string): string {
  const limpio = String(raw || "Otros").trim();
  const lower = limpio.toLowerCase();
  if (lower === "vitrina" || lower === "otros") return "Otros";
  if (lower === "bebidas") return "Bebidas";
  if (lower === "snacks") return "Snacks";
  if (lower === "helados") return "Helados";
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

export function useCierrePlanilla() {
  const [resumenUsuarios, setResumenUsuarios] = useState<ResumenUsuarioPlanilla[]>([]);
  const [turnosPendientes, setTurnosPendientes] = useState<any[]>([]);
  const [resumenCategorias, setResumenCategorias] = useState<MontoCategoria[]>([]);
  const [historialPlanillas, setHistorialPlanillas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const cargarDatosPlanilla = async () => {
    setLoading(true);

    // 1. Traer turnos cerrados que aún no pertenecen a una planilla
    const { data: cajasData, error: errorCajas } = await supabase
      .from("caja")
      .select(`*, usuarios ( id, nombre )`)
      .eq("estado", "cerrada")
      .is("planilla_id", null)
      .order("fecha_apertura", { ascending: true });

    if (errorCajas) {
      console.error("Error cargando cajas:", errorCajas);
      setLoading(false);
      return;
    }

    const cajas = cajasData || [];
    setTurnosPendientes(cajas);

    if (cajas.length > 0) {
      const cajaIds = cajas.map((c) => c.id);

      // 2. Traer ventas, pagos de créditos, compras, cierre por categorías y detalles de venta del periodo
      const [
        { data: ventasData },
        { data: pagosData },
        { data: comprasData },
        { data: catsCierreData },
        { data: detalleVentasData },
        { data: detallePagosData },
      ] = await Promise.all([
        supabase
          .from("ventas")
          .select("id, caja_id, usuario_id, total, monto_efectivo, monto_qr")
          .in("caja_id", cajaIds),
        supabase
          .from("pagos_creditos")
          .select("id, caja_id, total, monto_efectivo, monto_qr")
          .in("caja_id", cajaIds),
        supabase
          .from("compras")
          .select("id, caja_id, total, monto_efectivo, monto_qr")
          .in("caja_id", cajaIds),
        supabase
          .from("caja_categorias_cierre")
          .select("id, caja_id, categoria, efectivo, qr, total")
          .in("caja_id", cajaIds),
        supabase
          .from("detalle_ventas")
          .select(
            `cantidad, precio_unitario, ventas!inner ( id, caja_id, monto_efectivo, monto_qr ), productos ( categoria )`
          )
          .in("ventas.caja_id", cajaIds),
        supabase
          .from("pagos_creditos")
          .select(
            `id, caja_id, total, monto_efectivo, monto_qr, creditos ( detalle_creditos ( cantidad, precio_unitario, productos ( categoria ) ) )`
          )
          .in("caja_id", cajaIds),
      ]);

      // Categorías por turno para el detalle del turno
      const catsPorCaja = new Map<number, MontoCategoria[]>();
      cajaIds.forEach((id) => {
        const filasCierre = (catsCierreData || []).filter((r) => r.caja_id === id);
        catsPorCaja.set(id, normalizarCategorias(filasCierre));
      });

      // Categorías reales del periodo (ventas + pagos de créditos del periodo, sin repetir saldos iniciales por turno)
      const mapaCatsPeriodo = new Map<
        string,
        { categoria: string; efectivo: number; qr: number; total: number }
      >();

      const acumularCatPeriodo = (
        catRaw: string | undefined,
        ef: number,
        qr: number
      ) => {
        const nombre = canonizarCategoriaPeriodo(catRaw);
        const key = nombre.toLowerCase();
        const actual = mapaCatsPeriodo.get(key) || {
          categoria: nombre,
          efectivo: 0,
          qr: 0,
          total: 0,
        };
        const efNum = Number(ef) || 0;
        const qrNum = Number(qr) || 0;
        mapaCatsPeriodo.set(key, {
          categoria: nombre,
          efectivo: Number((actual.efectivo + efNum).toFixed(2)),
          qr: Number((actual.qr + qrNum).toFixed(2)),
          total: Number((actual.total + efNum + qrNum).toFixed(2)),
        });
      };

      (detalleVentasData || []).forEach((item: any) => {
        const subtotalItem =
          (Number(item.cantidad) || 0) * (Number(item.precio_unitario) || 0);
        const ventaPadre = item.ventas;
        const totalVentaPadre = (detalleVentasData || [])
          .filter((i: any) => i.ventas?.id === ventaPadre?.id)
          .reduce(
            (acc: number, i: any) =>
              acc + (Number(i.cantidad) || 0) * (Number(i.precio_unitario) || 0),
            0
          );
        const proporcion =
          totalVentaPadre > 0 ? subtotalItem / totalVentaPadre : 0;

        acumularCatPeriodo(
          item.productos?.categoria,
          (Number(ventaPadre?.monto_efectivo) || 0) * proporcion,
          (Number(ventaPadre?.monto_qr) || 0) * proporcion
        );
      });

      (detallePagosData || []).forEach((p: any) => {
        const montoPago = Number(p.total) || 0;
        if (montoPago <= 0) return;
        const efPago = Number(p.monto_efectivo) || 0;
        const qrPago = Number(p.monto_qr) || 0;

        const creds = Array.isArray(p.creditos)
          ? p.creditos
          : p.creditos
          ? [p.creditos]
          : [];
        const dets: any[] = [];
        creds.forEach((c: any) => {
          if (Array.isArray(c?.detalle_creditos)) dets.push(...c.detalle_creditos);
          else if (c?.detalle_creditos) dets.push(c.detalle_creditos);
        });

        const match = dets.find(
          (d: any) =>
            Math.abs(
              (Number(d.cantidad) || 0) * (Number(d.precio_unitario) || 0) -
                montoPago
            ) < 0.01
        );

        acumularCatPeriodo(match?.productos?.categoria || "Otros", efPago, qrPago);
      });

      setResumenCategorias(
        normalizarCategorias(Array.from(mapaCatsPeriodo.values()))
      );

      // 3. Agrupar información por responsable de caja
      const mapaUsuarios = new Map<string, ResumenUsuarioPlanilla>();

      cajas.forEach((caja) => {
        const uid = caja.responsable_id;
        const nombre = (caja.usuarios as any)?.nombre || "Sin nombre";

        if (!mapaUsuarios.has(uid)) {
          mapaUsuarios.set(uid, {
            usuario_id: uid,
            nombre,
            turnos: [],
            cantidad_turnos: 0,
            total_aperturas: 0,
            total_ventas_directas: 0,
            total_creditos_cobrados: 0,
            total_ventas: 0,
            total_efectivo: 0,
            total_qr: 0,
            total_compras: 0,
            total_esperado_caja: 0,
            total_declarado_cierre: 0,
            diferencia_caja: 0,
            pago_por_turno: 0,
            bonos: 0,
            descuentos: 0,
          });
        }

        const u = mapaUsuarios.get(uid)!;

        const ventasTurno = (ventasData || []).filter((v) => v.caja_id === caja.id);
        const pagosTurno = (pagosData || []).filter((p) => p.caja_id === caja.id);
        const comprasTurno = (comprasData || []).filter((c) => c.caja_id === caja.id);

        const sumVentas = ventasTurno.reduce((acc, v) => acc + Number(v.total || 0), 0);
        const sumVentasEf = ventasTurno.reduce((acc, v) => acc + Number(v.monto_efectivo || 0), 0);
        const sumVentasQr = ventasTurno.reduce((acc, v) => acc + Number(v.monto_qr || 0), 0);

        const sumPagos = pagosTurno.reduce((acc, p) => acc + Number(p.total || 0), 0);
        const sumPagosEf = pagosTurno.reduce((acc, p) => acc + Number(p.monto_efectivo || 0), 0);
        const sumPagosQr = pagosTurno.reduce((acc, p) => acc + Number(p.monto_qr || 0), 0);

        const sumCompras = comprasTurno.reduce((acc, c) => acc + Number(c.total || 0), 0);
        const sumComprasEf = comprasTurno.reduce((acc, c) => acc + Number(c.monto_efectivo || 0), 0);

        const apertura = Number(caja.monto_apertura || 0);
        const qrCaja = Number(caja.total_qr || 0);

        // CierreCaja guarda monto_cierre como (efectivo_ingresado + qr_final);
        // al restar qrCaja aislamos el efectivo contado real del turno.
        const cierreDeclarado =
          caja.monto_cierre !== null && caja.monto_cierre !== undefined
            ? Number((Number(caja.monto_cierre) - qrCaja).toFixed(2))
            : Number(caja.total_efectivo ?? 0);

        const efectivoEsperadoTurno = Number(
          (apertura + sumVentasEf + sumPagosEf - sumComprasEf).toFixed(2)
        );
        const diferenciaTurno = Number(
          (cierreDeclarado - efectivoEsperadoTurno).toFixed(2)
        );

        u.turnos.push({
          ...caja,
          categorias: catsPorCaja.get(caja.id) || [],
          resumenTurno: {
            ventas: sumVentas + sumPagos,
            efectivo: sumVentasEf + sumPagosEf,
            qr: sumVentasQr + sumPagosQr,
            compras: sumCompras,
            esperado: efectivoEsperadoTurno,
            declarado: cierreDeclarado,
            diferencia: diferenciaTurno,
          },
        });

        u.cantidad_turnos += 1;
        u.total_aperturas += apertura;
        u.total_ventas_directas += sumVentas;
        u.total_creditos_cobrados += sumPagos;
        u.total_ventas += sumVentas + sumPagos;
        u.total_efectivo += sumVentasEf + sumPagosEf;
        u.total_qr += sumVentasQr + sumPagosQr;
        u.total_compras += sumCompras;
        u.total_esperado_caja += efectivoEsperadoTurno;
        u.total_declarado_cierre += cierreDeclarado;
        u.diferencia_caja = Number((u.diferencia_caja + diferenciaTurno).toFixed(2));
      });

      setResumenUsuarios(Array.from(mapaUsuarios.values()));
    } else {
      setResumenUsuarios([]);
      setResumenCategorias(normalizarCategorias([]));
    }

    // 4. Cargar historial de planillas anteriores (incluye snapshot jsonb y nombre del responsable)
    const { data: histData } = await supabase
      .from("cierres_planilla")
      .select(`*, usuarios:cerrado_por ( nombre )`)
      .order("fecha_cierre", { ascending: false });

    setHistorialPlanillas(histData || []);
    setLoading(false);
  };

  useEffect(() => {
    cargarDatosPlanilla();
  }, []);

  const actualizarCampoUsuario = (
    usuarioId: string,
    campo: "pago_por_turno" | "bonos" | "descuentos",
    valor: number
  ) => {
    setResumenUsuarios((prev) =>
      prev.map((u) => (u.usuario_id === usuarioId ? { ...u, [campo]: valor } : u))
    );
  };

  const verificarCajasAbiertas = async () => {
    const { data, error } = await supabase
      .from("caja")
      .select("id, fecha_apertura, responsable_id, usuarios ( id, nombre )")
      .eq("estado", "abierta");

    if (error) {
      throw new Error("No se pudo verificar si hay cajas abiertas.");
    }

    return data || [];
  };

  const procesarCierrePlanilla = async (
    observaciones: string = "",
    fechaInicioPersonalizada?: string,
    snapshotBase?: PlanillaSnapshotExtendido
  ) => {
    if (turnosPendientes.length === 0) {
      return { ok: false, error: "No hay turnos cerrados pendientes de liquidar." };
    }

    setGuardando(true);

    try {
      const cajasAbiertas = await verificarCajasAbiertas();
      if (cajasAbiertas.length > 0) {
        const detalle = cajasAbiertas
          .map(
            (c: any) =>
              `Caja #${c.id} (${(c.usuarios as any)?.nombre || "Sin nombre"})`
          )
          .join(", ");
        setGuardando(false);
        return {
          ok: false,
          cajasAbiertas,
          error: `No se puede cerrar la planilla: hay ${cajasAbiertas.length} caja(s) abierta(s) (${detalle}). Ciérrala(s) primero.`,
        };
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      let cerradoPorNombre = user?.email || "Responsable";
      if (user?.id) {
        const { data: usuarioRow } = await supabase
          .from("usuarios")
          .select("nombre")
          .eq("id", user.id)
          .maybeSingle();
        if (usuarioRow?.nombre) {
          cerradoPorNombre = usuarioRow.nombre;
        }
      }

      const fechaInicio = fechaInicioPersonalizada
        ? new Date(fechaInicioPersonalizada).toISOString()
        : turnosPendientes[0].fecha_apertura;
      const fechaFin =
        turnosPendientes[turnosPendientes.length - 1].fecha_cierre ||
        new Date().toISOString();

      const totalesGlobales = resumenUsuarios.reduce(
        (acc, u) => {
          const netoUsuario =
            u.cantidad_turnos * u.pago_por_turno + u.bonos - u.descuentos;
          return {
            ventas: acc.ventas + u.total_ventas,
            efectivo: acc.efectivo + u.total_efectivo,
            qr: acc.qr + u.total_qr,
            compras: acc.compras + u.total_compras,
            creditos: acc.creditos + u.total_creditos_cobrados,
            diferencias: Number((acc.diferencias + u.diferencia_caja).toFixed(2)),
            pagado: acc.pagado + netoUsuario,
          };
        },
        {
          ventas: 0,
          efectivo: 0,
          qr: 0,
          compras: 0,
          creditos: 0,
          diferencias: 0,
          pagado: 0,
        }
      );

      const snapshotInicial: PlanillaSnapshotExtendido | null = snapshotBase
        ? {
            ...snapshotBase,
            fechaFin,
            cerradoPorNombre,
          }
        : null;

      const { data: planillaCreada, error: errPlanilla } = await supabase
        .from("cierres_planilla")
        .insert([
          {
            fecha_inicio: fechaInicio,
            fecha_fin: fechaFin,
            cerrado_por: user?.id,
            total_turnos: turnosPendientes.length,
            total_ventas_general: totalesGlobales.ventas,
            total_efectivo_general: totalesGlobales.efectivo,
            total_qr_general: totalesGlobales.qr,
            total_compras_general: totalesGlobales.compras,
            total_creditos_cobrados: totalesGlobales.creditos,
            total_diferencias_caja: totalesGlobales.diferencias,
            total_pagado_personal: totalesGlobales.pagado,
            observaciones,
            snapshot: snapshotInicial,
          },
        ])
        .select()
        .single();

      if (errPlanilla || !planillaCreada) {
        setGuardando(false);
        return {
          ok: false,
          error:
            "Error al crear cierre de planilla: " +
            (errPlanilla?.message || "Error desconocido"),
        };
      }

      let snapshotFinal: PlanillaSnapshotExtendido | null = null;
      if (snapshotBase) {
        snapshotFinal = {
          ...snapshotBase,
          planillaId: planillaCreada.id,
          fechaFin,
          cerradoPorNombre,
        };
        await supabase
          .from("cierres_planilla")
          .update({ snapshot: snapshotFinal })
          .eq("id", planillaCreada.id);
        guardarSnapshotLocal(snapshotFinal);
      }

      const detallesInsert = resumenUsuarios.map((u) => ({
        planilla_id: planillaCreada.id,
        usuario_id: u.usuario_id,
        cantidad_turnos: u.cantidad_turnos,
        total_aperturas: u.total_aperturas,
        total_ventas: u.total_ventas,
        total_efectivo: u.total_efectivo,
        total_qr: u.total_qr,
        total_compras: u.total_compras,
        total_esperado_caja: u.total_esperado_caja,
        total_declarado_cierre: u.total_declarado_cierre,
        diferencia_caja: u.diferencia_caja,
        pago_por_turno: u.pago_por_turno,
        bonos: u.bonos,
        descuentos: u.descuentos,
        neto_a_pagar:
          u.cantidad_turnos * u.pago_por_turno + u.bonos - u.descuentos,
      }));

      await supabase.from("detalle_planilla_usuarios").insert(detallesInsert);

      const cajaIds = turnosPendientes.map((c) => c.id);
      await supabase
        .from("caja")
        .update({ planilla_id: planillaCreada.id })
        .in("id", cajaIds);

      // Marca la planilla abierta actual como cerrada en Supabase para bloquear nuevas cajas hasta iniciar otra
      await cerrarPlanillaAbiertaEnSupabase(supabase, user?.id);

      await cargarDatosPlanilla();
      setGuardando(false);
      return { ok: true, ...planillaCreada, snapshot: snapshotFinal };
    } catch (error: any) {
      setGuardando(false);
      return {
        ok: false,
        error: error?.message || "Error al procesar el cierre de planilla.",
      };
    }
  };

  // Reconstruye el detalle completo de una planilla antigua (incluyendo inventario y responsable):
  // 1) Columna jsonb `planilla.snapshot`
  // 2) Reconstrucción desde `detalle_planilla_usuarios` + `caja` + `caja_categorias_cierre` + `obtenerInventarioPlanilla`
  const obtenerDetallePlanillaHistorica = async (
    planilla: any
  ): Promise<PlanillaSnapshotExtendido | null> => {
    if (!planilla?.id) return null;

    const responsableHistorico =
      planilla.usuarios?.nombre ||
      (planilla?.snapshot && typeof planilla.snapshot === "object"
        ? (planilla.snapshot as any).cerradoPorNombre
        : undefined) ||
      undefined;

    if (planilla?.snapshot && typeof planilla.snapshot === "object") {
      const snapObj = planilla.snapshot as PlanillaSnapshotExtendido;
      let inventario = snapObj.inventario;

      if (!Array.isArray(inventario) || inventario.length === 0) {
        const { data: cajasSnap } = await supabase
          .from("caja")
          .select("id")
          .eq("planilla_id", planilla.id);
        const idsSnap = (cajasSnap || []).map((c: any) => Number(c.id));
        const invData = await obtenerInventarioPlanilla(idsSnap);
        inventario = invData.items;
      }

      return {
        ...snapObj,
        planillaId: snapObj.planillaId ?? planilla.id,
        cerradoPorNombre: responsableHistorico,
        inventario,
      };
    }

    const [{ data: detallesRows }, { data: cajasPlanilla }] = await Promise.all([
      supabase
        .from("detalle_planilla_usuarios")
        .select(`*, usuarios ( id, nombre )`)
        .eq("planilla_id", planilla.id),
      supabase
        .from("caja")
        .select(
          `id, fecha_apertura, fecha_cierre, monto_apertura, monto_cierre, total_efectivo, total_qr`
        )
        .eq("planilla_id", planilla.id),
    ]);

    const idsCajas = (cajasPlanilla || []).map((c: any) => Number(c.id));
    const [{ data: catsRows }, invData] = await Promise.all([
      idsCajas.length > 0
        ? supabase
            .from("caja_categorias_cierre")
            .select("categoria, efectivo, qr, total")
            .in("caja_id", idsCajas)
        : Promise.resolve({ data: [] as any[] }),
      obtenerInventarioPlanilla(idsCajas),
    ]);

    const usuarios = (detallesRows || []).map((d: any) => ({
      usuario_id: String(d.usuario_id),
      nombre: d.usuarios?.nombre || "Usuario",
      cantidad_turnos: Number(d.cantidad_turnos) || 0,
      total_ventas: Number(d.total_ventas) || 0,
      total_efectivo: Number(d.total_efectivo) || 0,
      total_qr: Number(d.total_qr) || 0,
      total_compras: Number(d.total_compras) || 0,
      diferencia_caja: Number(d.diferencia_caja) || 0,
      pago_por_turno: Number(d.pago_por_turno) || 0,
      bonos: Number(d.bonos) || 0,
      descuentos: Number(d.descuentos) || 0,
      neto: Number(d.neto_a_pagar) || 0,
      turnos: (cajasPlanilla || []).map((c: any) => {
        const qrC = Number(c.total_qr || 0);
        const efEsp = Number(c.monto_apertura || 0) + Number(c.total_efectivo || 0);
        const efDec =
          c.monto_cierre !== null && c.monto_cierre !== undefined
            ? Number((Number(c.monto_cierre) - qrC).toFixed(2))
            : Number(c.total_efectivo ?? 0);
        return {
          id: c.id,
          fecha_apertura: c.fecha_apertura,
          fecha_cierre: c.fecha_cierre,
          ventas: Number(c.total_efectivo || 0) + qrC,
          efectivo: Number(c.total_efectivo || 0),
          qr: qrC,
          esperado: efEsp,
          declarado: efDec,
          diferencia: Number((efDec - efEsp).toFixed(2)),
        };
      }),
    }));

    return {
      planillaId: planilla.id,
      fechaInicio: planilla.fecha_inicio,
      fechaFin: planilla.fecha_fin,
      fechaCierre: planilla.fecha_cierre || planilla.fecha_fin,
      cerradoPorNombre: responsableHistorico,
      observacionesLimpias: String(planilla.observaciones || ""),
      totalTurnos: Number(planilla.total_turnos) || 0,
      totalVentas: Number(planilla.total_ventas_general) || 0,
      totalEfectivo: Number(planilla.total_efectivo_general) || 0,
      totalQr: Number(planilla.total_qr_general) || 0,
      totalCompras: Number(planilla.total_compras_general) || 0,
      totalDiferencias: Number(planilla.total_diferencias_caja) || 0,
      totalPagadoPersonal: Number(planilla.total_pagado_personal) || 0,
      categorias: normalizarCategorias(catsRows || []),
      usuarios,
      inventario: invData.items,
    };
  };

  return {
    resumenUsuarios,
    turnosPendientes,
    resumenCategorias,
    historialPlanillas,
    loading,
    guardando,
    actualizarCampoUsuario,
    procesarCierrePlanilla,
    cargarDatosPlanilla,
    obtenerDetallePlanillaHistorica,
    verificarCajasAbiertas,
  };
}