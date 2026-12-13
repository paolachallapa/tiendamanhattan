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
import {
  ItemInventarioPlanilla,
  obtenerInventarioPlanilla,
} from "./utils/inventarioPlanilla";
import {
  abrirPlanillaEnSupabase,
  cerrarPlanillaAbiertaEnSupabase,
  obtenerEstadoAperturaDesdeSupabase,
} from "./utils/estadoPlanillaSupabase";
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

interface CajaAbiertaInfo {
  id: number;
  responsable: string;
  fechaApertura?: string;
}

type PlanillaSnapshotConInventario = PlanillaSnapshot & {
  inventario?: ItemInventarioPlanilla[];
};

function toDatetimeLocalValue(isoOrDate?: string): string {
  const base = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(base.getTime())) {
    const ahora = new Date();
    ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset());
    return ahora.toISOString().slice(0, 16);
  }
  base.setMinutes(base.getMinutes() - base.getTimezoneOffset());
  return base.toISOString().slice(0, 16);
}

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
  const [reporteActivo, setReporteActivo] =
    useState<PlanillaSnapshotConInventario | null>(null);
  const [movimientosPlanilla, setMovimientosPlanilla] = useState<
    MovimientoPlanillaItem[]
  >([]);
  const [cargandoMovimientos, setCargandoMovimientos] = useState(false);

  const [inventarioPeriodo, setInventarioPeriodo] = useState<
    ItemInventarioPlanilla[]
  >([]);
  const [productosSinStock, setProductosSinStock] = useState<
    ItemInventarioPlanilla[]
  >([]);

  const [modalSinStockAbierto, setModalSinStockAbierto] = useState(false);
  const [modalCajasAbiertas, setModalCajasAbiertas] = useState(false);

  const [cajasAbiertasActivas, setCajasAbiertasActivas] = useState<
    CajaAbiertaInfo[]
  >([]);
  const [errorCierrePlanilla, setErrorCierrePlanilla] = useState<string | null>(
    null
  );
  const [validandoCajas, setValidandoCajas] = useState(false);

  const [planillaIniciada, setPlanillaIniciada] = useState<boolean>(false);
  const [cargandoPlanilla, setCargandoPlanilla] = useState<boolean>(false);
  const [fechaInicioPlanilla, setFechaInicioPlanilla] = useState<string>(() =>
    toDatetimeLocalValue()
  );

  // Sincroniza el estado de planilla abierta desde Supabase
  useEffect(() => {
    let activo = true;

    const sincronizarPlanillaSupabase = async () => {
      const estado = await obtenerEstadoAperturaDesdeSupabase(supabase);
      if (!activo) return;

      if (estado.planillaAbierta) {
        setPlanillaIniciada(true);
        if (estado.fechaInicioPlanilla) {
          setFechaInicioPlanilla(toDatetimeLocalValue(estado.fechaInicioPlanilla));
        }
      } else {
        setPlanillaIniciada(false);
      }
    };

    sincronizarPlanillaSupabase();

    return () => {
      activo = false;
    };
  }, []);

  const consultarCajasAbiertas = async (): Promise<CajaAbiertaInfo[]> => {
    const { data, error } = await supabase
      .from("caja")
      .select("id, fecha_apertura, responsable_id, usuarios ( id, nombre )")
      .eq("estado", "abierta");

    if (error) {
      throw new Error("No se pudo verificar si existen cajas abiertas.");
    }

    const lista = (data || []).map((c: any) => ({
      id: Number(c.id),
      responsable: (c.usuarios as any)?.nombre || "Responsable sin nombre",
      fechaApertura: c.fecha_apertura,
    }));

    setCajasAbiertasActivas(lista);
    return lista;
  };

  useEffect(() => {
    let cancelado = false;

    const cargarMovimientosEInventario = async () => {
      setCargandoMovimientos(true);

      const { data: cajasAbiertas } = await supabase
        .from("caja")
        .select("id, fecha_apertura, responsable_id, usuarios ( id, nombre )")
        .eq("estado", "abierta");

      if (!cancelado) {
        setCajasAbiertasActivas(
          (cajasAbiertas || []).map((a: any) => ({
            id: Number(a.id),
            responsable: (a.usuarios as any)?.nombre || "Responsable sin nombre",
            fechaApertura: a.fecha_apertura,
          }))
        );
      }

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

      const invData = await obtenerInventarioPlanilla(cajaIds);
      if (!cancelado) {
        setInventarioPeriodo(invData.items);
        setProductosSinStock(invData.sinStock);
      }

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
          .select("id, caja_id, total, monto_efectivo, monto_qr, fecha")
          .in("caja_id", cajaIds)
          .order("fecha", { ascending: false }),
        supabase
          .from("movimientos_caja")
          .select(
            "id, caja_id, tipo, categoria, monto, monto_efectivo, monto_qr, fecha"
          )
          .in("caja_id", cajaIds)
          .order("fecha", { ascending: false }),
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
          fecha: m.fecha || new Date().toISOString(),
          titulo: m.categoria
            ? `${m.tipo || "Movimiento"} · ${m.categoria}`
            : m.tipo || "Movimiento de caja",
          medio,
          importe: esEgreso ? -montoBase : montoBase,
          turnoLabel: meta.label,
          responsable: meta.responsable,
        });
      }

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
            fecha: v.fecha || new Date().toISOString(),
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

    cargarMovimientosEInventario();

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

  const handleIniciarPlanilla = async () => {
    setErrorCierrePlanilla(null);
    setCargandoPlanilla(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const fechaIso = fechaInicioPlanilla
        ? new Date(fechaInicioPlanilla).toISOString()
        : new Date().toISOString();

      await abrirPlanillaEnSupabase(supabase, user?.id, fechaIso);
      setPlanillaIniciada(true);
    } catch (err: any) {
      setErrorCierrePlanilla(
        err?.message || "No se pudo iniciar la planilla en Supabase."
      );
    } finally {
      setCargandoPlanilla(false);
    }
  };

  const handleReiniciarInicio = async () => {
    setErrorCierrePlanilla(null);
    setCargandoPlanilla(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      await cerrarPlanillaAbiertaEnSupabase(supabase, user?.id);
      setPlanillaIniciada(false);
    } catch (err: any) {
      setErrorCierrePlanilla(
        err?.message || "No se pudo reiniciar la planilla en Supabase."
      );
    } finally {
      setCargandoPlanilla(false);
    }
  };

  const construirSnapshotActual = (
    planillaId?: number | string
  ): PlanillaSnapshotConInventario => {
    const base = construirSnapshot({
      planillaId,
      fechaInicio: fechaInicioPlanilla,
      observaciones,
      resumenUsuarios,
      turnosPendientes,
      categorias,
    });
    return {
      ...base,
      inventario: inventarioPeriodo,
    };
  };

  const handleConfirmarCierre = async () => {
    setErrorCierrePlanilla(null);
    setValidandoCajas(true);

    try {
      const abiertas = await consultarCajasAbiertas();
      if (abiertas.length > 0) {
        const detalleCajas = abiertas
          .map((c) => `Caja #${c.id} (${c.responsable})`)
          .join(", ");
        setErrorCierrePlanilla(
          `No se puede cerrar la planilla porque hay ${abiertas.length} caja(s) abierta(s): ${detalleCajas}. Ciérrala(s) primero antes de confirmar el cierre.`
        );
        setModalCajasAbiertas(true);
        return;
      }

      const snapshot = construirSnapshotActual();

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

      if (!resultado || resultado.ok === false) {
        setErrorCierrePlanilla(
          resultado?.error || "No se pudo completar el cierre de planilla."
        );
        return;
      }

      const snapshotFinal: PlanillaSnapshotConInventario = resultado?.snapshot
        ? {
            ...resultado.snapshot,
            inventario: resultado.snapshot.inventario || inventarioPeriodo,
          }
        : {
            ...snapshot,
            planillaId: resultado?.id ?? resultado?.planilla?.id,
          };

      guardarSnapshotLocal(snapshotFinal);
      setReporteActivo(snapshotFinal);
      setPlanillaIniciada(false);
      setObservaciones("");
    } catch (err: any) {
      setErrorCierrePlanilla(
        err?.message || "Ocurrió un error al validar o cerrar la planilla."
      );
    } finally {
      setValidandoCajas(false);
    }
  };

  const handleVerPlanillaAntigua = async (planilla: any) => {
    const desdeDb = await obtenerDetallePlanillaHistorica?.(planilla);
    const invGuardado =
      planilla?.snapshot?.inventario || desdeDb?.inventario || inventarioPeriodo;

    if (
      desdeDb &&
      (desdeDb.usuarios.length > 0 ||
        desdeDb.categorias.some((c: any) => Number(c.total) > 0))
    ) {
      setReporteActivo({
        ...desdeDb,
        inventario: invGuardado,
      });
      return;
    }

    const snap = obtenerSnapshotPlanilla(planilla, resumenUsuarios, categorias);
    setReporteActivo({
      ...snap,
      inventario: invGuardado,
    });
  };

  const bloqueandoCierre = guardando || validandoCajas;

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-6">
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">
            Cierre de Planillas y Turnos
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Inicia el periodo de planilla, revisa efectivo, QR, movimientos,
            categorías e inventario, y genera comprobante PDF.
          </p>
        </div>

        <InicioPlanillaBar
          fechaInicio={fechaInicioPlanilla}
          planillaIniciada={planillaIniciada}
          cargando={cargandoPlanilla}
          onChangeFecha={setFechaInicioPlanilla}
          onIniciar={handleIniciarPlanilla}
          onReiniciar={handleReiniciarInicio}
        />
      </header>

      {/* BOTONES COMPACTOS DE AVISO (SIN STOCK / CAJAS ABIERTAS) */}
      {(productosSinStock.length > 0 ||
        cajasAbiertasActivas.length > 0 ||
        errorCierrePlanilla) && (
        <div className="flex flex-wrap items-center gap-2.5">
          {productosSinStock.length > 0 && (
            <button
              type="button"
              onClick={() => setModalSinStockAbierto(true)}
              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold transition-colors cursor-pointer"
            >
              Sin stock ({productosSinStock.length}) · Ver detalle
            </button>
          )}

          {cajasAbiertasActivas.length > 0 && (
            <button
              type="button"
              onClick={() => setModalCajasAbiertas(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold transition-colors cursor-pointer"
            >
              Cajas abiertas ({cajasAbiertasActivas.length}) · Revisar
            </button>
          )}

          {errorCierrePlanilla && (
            <span className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
              {errorCierrePlanilla}
            </span>
          )}
        </div>
      )}

      {/* ACCESO RÁPIDO AL CIERRE DE PLANILLA ARRIBA */}
      {turnosPendientes.length > 0 && (
        <div className="bg-white p-4 md:px-6 rounded-2xl border border-indigo-100 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-xl">
              Cierre listo para {turnosPendientes.length} turno(s)
            </span>
            <span className="text-xs text-slate-600">
              Total planilla:{" "}
              <strong className="text-slate-900 tabular-nums">
                Bs {totalPlanilla.toFixed(2)}
              </strong>
            </span>
          </div>

          <button
            type="button"
            disabled={bloqueandoCierre || cajasAbiertasActivas.length > 0}
            onClick={handleConfirmarCierre}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-500 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            {validandoCajas
              ? "Verificando cajas..."
              : guardando
              ? "Cerrando planilla..."
              : "Confirmar Cierre y Generar PDF"}
          </button>
        </div>
      )}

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
          guardando={bloqueandoCierre || cajasAbiertasActivas.length > 0}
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

      {/* MODAL PRODUCTOS SIN STOCK */}
      {modalSinStockAbierto && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-900">
                Productos Sin Stock ({productosSinStock.length})
              </h2>
              <button
                type="button"
                onClick={() => setModalSinStockAbierto(false)}
                className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Estos productos figuran con stock en 0 y se incluirán en el PDF
              de inventario.
            </p>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-2xl">
              {productosSinStock.map((p) => (
                <div
                  key={p.producto_id}
                  className="px-4 py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-800">{p.nombre}</p>
                    <p className="text-[11px] text-slate-400">{p.categoria}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold">
                    Stock: {p.stockActual}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL CAJAS ABIERTAS */}
      {modalCajasAbiertas && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-900">
                Cajas Abiertas ({cajasAbiertasActivas.length})
              </h2>
              <button
                type="button"
                onClick={() => setModalCajasAbiertas(false)}
                className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Debes cerrar estas cajas antes de confirmar el cierre de la
              planilla.
            </p>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {cajasAbiertasActivas.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-amber-950">Caja #{c.id}</p>
                    <p className="text-amber-800">
                      Responsable: {c.responsable}
                    </p>
                  </div>
                  {c.fechaApertura && (
                    <span className="text-[11px] text-amber-700">
                      {new Date(c.fechaApertura).toLocaleString()}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => consultarCajasAbiertas()}
                className="px-4 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold cursor-pointer"
              >
                Actualizar lista
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}