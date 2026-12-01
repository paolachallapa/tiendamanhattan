"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../../lib/supabase";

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

export function useCierrePlanilla() {
  const [resumenUsuarios, setResumenUsuarios] = useState<ResumenUsuarioPlanilla[]>([]);
  const [turnosPendientes, setTurnosPendientes] = useState<any[]>([]);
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

      // 2. Traer ventas, pagos de créditos y compras de esos turnos
      const [{ data: ventasData }, { data: pagosData }, { data: comprasData }] = await Promise.all([
        supabase.from("ventas").select("id, caja_id, usuario_id, total, monto_efectivo, monto_qr").in("caja_id", cajaIds),
        supabase.from("pagos_creditos").select("id, caja_id, total, monto_efectivo, monto_qr").in("caja_id", cajaIds),
        supabase.from("compras").select("id, caja_id, total, monto_efectivo, monto_qr").in("caja_id", cajaIds),
      ]);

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

        // Filtrar movimientos de este turno específico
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
        const cierreDeclarado = Number(caja.monto_cierre ?? caja.total_efectivo ?? 0);
        const efectivoEsperadoTurno = apertura + sumVentasEf + sumPagosEf - sumComprasEf;
        const diferenciaTurno = cierreDeclarado - efectivoEsperadoTurno;

        u.turnos.push({
          ...caja,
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
        u.diferencia_caja += diferenciaTurno;
      });

      setResumenUsuarios(Array.from(mapaUsuarios.values()));
    } else {
      setResumenUsuarios([]);
    }

    // 4. Cargar historial de planillas anteriores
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

  const procesarCierrePlanilla = async (observaciones: string = "") => {
    if (turnosPendientes.length === 0) return;
    setGuardando(true);

    const { data: { user } } = await supabase.auth.getUser();

    const fechaInicio = turnosPendientes[0].fecha_apertura;
    const fechaFin = turnosPendientes[turnosPendientes.length - 1].fecha_cierre || new Date().toISOString();

    const totalesGlobales = resumenUsuarios.reduce(
      (acc, u) => {
        const netoUsuario = u.cantidad_turnos * u.pago_por_turno + u.bonos - u.descuentos;
        return {
          ventas: acc.ventas + u.total_ventas,
          efectivo: acc.efectivo + u.total_efectivo,
          qr: acc.qr + u.total_qr,
          compras: acc.compras + u.total_compras,
          creditos: acc.creditos + u.total_creditos_cobrados,
          diferencias: acc.diferencias + u.diferencia_caja,
          pagado: acc.pagado + netoUsuario,
        };
      },
      { ventas: 0, efectivo: 0, qr: 0, compras: 0, creditos: 0, diferencias: 0, pagado: 0 }
    );

    // 1. Insertar cabecera de planilla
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
        },
      ])
      .select()
      .single();

    if (errPlanilla || !planillaCreada) {
      alert("Error al crear cierre de planilla: " + errPlanilla?.message);
      setGuardando(false);
      return;
    }

    // 2. Insertar detalle por usuario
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
      neto_a_pagar: u.cantidad_turnos * u.pago_por_turno + u.bonos - u.descuentos,
    }));

    await supabase.from("detalle_planilla_usuarios").insert(detallesInsert);

    // 3. Marcar todos los turnos incluidos con el planilla_id
    const cajaIds = turnosPendientes.map((c) => c.id);
    await supabase
      .from("caja")
      .update({ planilla_id: planillaCreada.id })
      .in("id", cajaIds);

    alert("Cierre de planilla registrado correctamente");
    await cargarDatosPlanilla();
    setGuardando(false);
  };

  return {
    resumenUsuarios,
    turnosPendientes,
    historialPlanillas,
    loading,
    guardando,
    actualizarCampoUsuario,
    procesarCierrePlanilla,
    cargarDatosPlanilla,
  };
}