"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../../lib/supabase";
import { useCierrePlanilla } from "../hooks/useCierrePlanilla";
import { PlanillaSnapshot } from "./types";
import {
  construirSnapshot,
  guardarSnapshotLocal,
  normalizarCategorias,
  obtenerSnapshotPlanilla,
} from "./utils/planillaSnapshot";
import { InicioPlanillaBar } from "./components/InicioPlanillaBar";
import { ResumenPlanillaCards } from "./components/ResumenPlanillaCards";
import { CategoriasPlanillaGrid } from "./components/CategoriasPlanillaGrid";
import {
  MovimientosPlanillaCard,
  MovimientoPlanillaItem,
} from "./components/MovimientosPlanillaCard";
import { TablaUsuariosPlanilla } from "./components/TablaUsuariosPlanilla";
import { HistorialPlanillasCard } from "./components/HistorialPlanillasCard";
import { ReportePlanillaImprimible } from "./components/ReportePlanillaImprimible";

export default function CierrePlanillaPage() {
  const hookData: any = useCierrePlanilla();
  const {
    resumenUsuarios = [],
    turnosPendientes = [],
    historialPlanillas = [],
    loading = false,
    guardando = false,
    actualizarCampoUsuario,
    procesarCierrePlanilla,
    obtenerDetallePlanillaHistorica,
  } = hookData;

  const [observaciones, setObservaciones] = useState("");
  const [reporteActivo, setReporteActivo] = useState<PlanillaSnapshot | null>(
    null
  );
  const [movimientosPlanilla, setMovimientosPlanilla] = useState<
    MovimientoPlanillaItem[]
  >([]);
  const [cargandoMovimientos, setCargandoMovimientos] = useState(false);

  const [planillaIniciada, setPlanillaIniciada] = useState<boolean>(false);
  const [fechaInicioPlanilla, setFechaInicioPlanilla] = useState<string>(() => {
    const ahora = new Date();
    ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset());
    return ahora.toISOString().slice(0, 16);
  });

  useEffect(() => {
    const guardada = localStorage.getItem("planilla_activa_inicio");
    if (guardada) {
      setFechaInicioPlanilla(guardada);
      setPlanillaIniciada(true);
    }
  }, []);

  // Carga movimientos/ingresos/ventas de los turnos pendientes y de cualquier caja abierta activa
  useEffect(() => {
    let cancelado = false;

    const cargarMovimientos = async () => {
      setCargandoMovimientos(true);

      const { data: cajasAbiertas } = await supabase
        .from("caja")
        .select("id, fecha_apertura, responsable_id, usuarios ( id, nombre )")
        .eq("estado", "abierta");

      const turnosMap = new Map<
        number,
        { label: string; responsable: string }
      >();

      for (const t of turnosPendientes || []) {
        turnosMap.set(Number(t.id), {
          label: `Turno #${t.id} · ${new Date(
            t.fecha_apertura
          ).toLocaleDateString()}`,
          responsable: (t.usuarios as any)?.nombre || "Responsable",
        });
      }

      for (const a of cajasAbiertas || []) {
        turnosMap.set(Number(a.id), {
          label: `Turno #${a.id} (Abierto)`,
          responsable: (a.usuarios as any)?.nombre || "Responsable",
        });
      }

      const cajaIds = Array.from(turnosMap.keys());
      if (cajaIds.length === 0) {
        if (!cancelado) {
          setMovimientosPlanilla([]);
          setCargandoMovimientos(false);
        }
        return;
      }

      const [{ data: ventasRows }, { data: movsRows }] = await Promise.all([
        supabase
          .from("ventas")
          .select("id, caja_id, total, monto_efectivo, monto_qr, created_at")
          .in("caja_id", cajaIds)
          .order("created_at", { ascending: false }),
        supabase
          .from("movimientos_caja")
          .select(
            "id, caja_id, tipo, categoria, descripcion, monto, monto_efectivo, monto_qr, created_at"
          )
          .in("caja_id", cajaIds)
          .order("created_at", { ascending: false }),
      ]);

      const items: MovimientoPlanillaItem[] = [];

      for (const m of movsRows || []) {
        const meta = turnosMap.get(Number(m.caja_id)) || {
          label: `Turno #${m.caja_id}`,
          responsable: "Caja",
        };
        const ef = Number(m.monto_efectivo || 0);
        const qr = Number(m.monto_qr || 0);
        const medio: MovimientoPlanillaItem["medio"] =
          ef > 0 && qr > 0 ? "Mixto" : qr > 0 ? "QR" : "Efectivo";

        const esEgreso =
          String(m.tipo || "").toUpperCase() === "COMPRA" ||
          String(m.tipo || "").toUpperCase() === "EGRESO";
        const montoBase = Math.abs(Number(m.monto || ef + qr || 0));

        items.push({
          id: `mov-${m.id}`,
          fecha: m.created_at || new Date().toISOString(),
          titulo: m.categoria
            ? `${m.tipo || "Movimiento"} · ${m.categoria}`
            : m.tipo || "Movimiento de caja",
          detalle: m.descripcion || undefined,
          medio,
          importe: esEgreso ? -montoBase : montoBase,
          turnoLabel: meta.label,
          responsable: meta.responsable,
        });
      }

      // Si no hay registros en movimientos_caja para esos turnos, mostrar ventas directas
      if ((movsRows || []).length === 0) {
        for (const v of ventasRows || []) {
          const meta = turnosMap.get(Number(v.caja_id)) || {
            label: `Turno #${v.caja_id}`,
            responsable: "Caja",
          };
          const ef = Number(v.monto_efectivo || 0);
          const qr = Number(v.monto_qr || 0);
          const medio: MovimientoPlanillaItem["medio"] =
            ef > 0 && qr > 0 ? "Mixto" : qr > 0 ? "QR" : "Efectivo";

          items.push({
            id: `venta-${v.id}`,
            fecha: v.created_at || new Date().toISOString(),
            titulo: `Venta #${v.id}`,
            medio,
            importe: Number(v.total || ef + qr || 0),
            turnoLabel: meta.label,
            responsable: meta.responsable,
          });
        }
      }

      items.sort(
        (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
      );

      if (!cancelado) {
        setMovimientosPlanilla(items);
        setCargandoMovimientos(false);
      }
    };

    cargarMovimientos();

    return () => {
      cancelado = true;
    };
  }, [turnosPendientes]);

  const categorias = useMemo(
    () => normalizarCategorias(hookData.resumenCategorias, turnosPendientes),
    [hookData.resumenCategorias, turnosPendientes]
  );

  if (loading) {
    return <div className="p-12 text-center">Cargando turnos y ventas...</div>;
  }

  const totalVentas = resumenUsuarios.reduce(
    (acc: number, u: any) => acc + (Number(u.total_ventas) || 0),
    0
  );
  const totalEfectivo = resumenUsuarios.reduce(
    (acc: number, u: any) => acc + (Number(u.total_efectivo) || 0),
    0
  );
  const totalQr = resumenUsuarios.reduce(
    (acc: number, u: any) => acc + (Number(u.total_qr) || 0),
    0
  );
  const totalDiferencias = resumenUsuarios.reduce(
    (acc: number, u: any) => acc + (Number(u.diferencia_caja) || 0),
    0
  );
  const totalPlanilla = resumenUsuarios.reduce(
    (acc: number, u: any) =>
      acc +
      ((Number(u.cantidad_turnos) || 0) * (Number(u.pago_por_turno) || 0) +
        (Number(u.bonos) || 0) -
        (Number(u.descuentos) || 0)),
    0
  );

  const handleIniciarPlanilla = () => {
    localStorage.setItem("planilla_activa_inicio", fechaInicioPlanilla);
    setPlanillaIniciada(true);
  };

  const handleReiniciarInicio = () => {
    localStorage.removeItem("planilla_activa_inicio");
    setPlanillaIniciada(false);
  };

  const construirSnapshotActual = (planillaId?: number | string) =>
    construirSnapshot({
      planillaId,
      fechaInicio: fechaInicioPlanilla,
      observaciones,
      resumenUsuarios,
      turnosPendientes,
      categorias,
    });

  const handleConfirmarCierre = async () => {
    const snapshot = construirSnapshotActual();

    guardarSnapshotLocal(snapshot);

    const obsFinal = planillaIniciada
      ? `[Inicio planilla: ${new Date(
          fechaInicioPlanilla
        ).toLocaleString()}] ${observaciones}`.trim()
      : observaciones;

    const resultado = await procesarCierrePlanilla?.(
      obsFinal,
      fechaInicioPlanilla,
      snapshot
    );

    const snapshotFinal: PlanillaSnapshot = resultado?.snapshot || {
      ...snapshot,
      planillaId: resultado?.id ?? resultado?.planilla?.id,
    };

    guardarSnapshotLocal(snapshotFinal);
    setReporteActivo(snapshotFinal);
    handleReiniciarInicio();
    setObservaciones("");
  };

  const handleVerPlanillaAntigua = async (planilla: any) => {
    const desdeDb = await obtenerDetallePlanillaHistorica?.(planilla);
    if (
      desdeDb &&
      (desdeDb.usuarios.length > 0 ||
        desdeDb.categorias.some((c: any) => Number(c.total) > 0))
    ) {
      setReporteActivo(desdeDb);
      return;
    }

    const snap = obtenerSnapshotPlanilla(planilla, resumenUsuarios, categorias);
    setReporteActivo(snap);
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">
            Cierre de Planillas y Turnos
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Inicia el periodo de planilla, revisa efectivo, QR, movimientos y
            categorías, y genera comprobante imprimible/PDF.
          </p>
        </div>

        <InicioPlanillaBar
          fechaInicio={fechaInicioPlanilla}
          planillaIniciada={planillaIniciada}
          onChangeFecha={setFechaInicioPlanilla}
          onIniciar={handleIniciarPlanilla}
          onReiniciar={handleReiniciarInicio}
        />
      </header>

      <ResumenPlanillaCards
        turnosCerrados={turnosPendientes.length}
        totalVentas={totalVentas}
        totalEfectivo={totalEfectivo}
        totalQr={totalQr}
        totalDiferencias={totalDiferencias}
        totalPlanilla={totalPlanilla}
      />

      <CategoriasPlanillaGrid
        categorias={categorias}
        etiquetaPeriodo={
          planillaIniciada
            ? `Desde: ${new Date(fechaInicioPlanilla).toLocaleString()}`
            : "Periodo actual"
        }
      />

      {cargandoMovimientos ? (
        <div className="bg-white p-6 rounded-3xl border border-gray-100 text-xs text-gray-400">
          Cargando movimientos de la planilla...
        </div>
      ) : (
        <MovimientosPlanillaCard
          movimientos={movimientosPlanilla}
          onVerPdf={() => setReporteActivo(construirSnapshotActual())}
        />
      )}

      {turnosPendientes.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl text-center border border-gray-100 shadow-sm">
          <p className="text-gray-500 font-bold">
            No hay turnos cerrados pendientes de liquidar en planilla.
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Los turnos aparecerán aquí automáticamente cuando los usuarios
            cierren su caja.
          </p>
        </div>
      ) : (
        <TablaUsuariosPlanilla
          resumenUsuarios={resumenUsuarios}
          observaciones={observaciones}
          guardando={guardando}
          onChangeObservaciones={setObservaciones}
          onActualizarCampo={(uid, campo, val) =>
            actualizarCampoUsuario?.(uid, campo, val)
          }
          onConfirmarCierre={handleConfirmarCierre}
        />
      )}

      <HistorialPlanillasCard
        historialPlanillas={historialPlanillas}
        onVerPlanilla={handleVerPlanillaAntigua}
      />

      <ReportePlanillaImprimible
        snapshot={reporteActivo}
        onClose={() => setReporteActivo(null)}
      />
    </div>
  );
}