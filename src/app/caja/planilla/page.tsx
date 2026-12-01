"use client";

import { useState, Fragment } from "react";
import { useCierrePlanilla } from "../hooks/useCierrePlanilla";
import { ChevronDown, ChevronUp, CheckCircle2, AlertTriangle } from "lucide-react";

export default function CierrePlanillaPage() {
  const {
    resumenUsuarios,
    turnosPendientes,
    historialPlanillas,
    loading,
    guardando,
    actualizarCampoUsuario,
    procesarCierrePlanilla,
  } = useCierrePlanilla();

  const [usuarioExpandido, setUsuarioExpandido] = useState<string | null>(null);
  const [observaciones, setObservaciones] = useState("");

  if (loading) return <div className="p-12 text-center">Cargando turnos y ventas...</div>;

  const totalVentasPeriodo = resumenUsuarios.reduce((acc, u) => acc + u.total_ventas, 0);
  const totalEfectivoPeriodo = resumenUsuarios.reduce((acc, u) => acc + u.total_efectivo, 0);
  const totalQrPeriodo = resumenUsuarios.reduce((acc, u) => acc + u.total_qr, 0);
  const totalDiferencias = resumenUsuarios.reduce((acc, u) => acc + u.diferencia_caja, 0);
  const totalPagarPlanilla = resumenUsuarios.reduce(
    (acc, u) => acc + (u.cantidad_turnos * u.pago_por_turno + u.bonos - u.descuentos),
    0
  );

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      <header className="flex justify-between items-center">
        <a
          href="/dashboard"
          className="bg-white px-5 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100 hover:bg-gray-50"
        >
          ← Volver 
        </a>
        <h1 className="text-3xl font-black text-gray-900">Cierre de Planillas y Turnos</h1>
        <div />
      </header>

      {/* TARJETAS DE RESUMEN GLOBAL DE TURNOS SIN LIQUIDAR */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-indigo-600 text-white p-5 rounded-3xl shadow-lg">
          <p className="text-xs font-bold uppercase text-indigo-200">Turnos Cerrados</p>
          <p className="text-2xl font-black mt-1">{turnosPendientes.length}</p>
        </div>

        <div className="bg-emerald-500 text-white p-5 rounded-3xl shadow-lg">
          <p className="text-xs font-bold uppercase text-emerald-100">Ventas Totales</p>
          <p className="text-2xl font-black mt-1">Bs{totalVentasPeriodo.toFixed(2)}</p>
        </div>

        <div className="bg-teal-600 text-white p-5 rounded-3xl shadow-lg">
          <p className="text-xs font-bold uppercase text-teal-100">Efectivo / QR</p>
          <p className="text-sm font-black mt-1">Ef: Bs{totalEfectivoPeriodo.toFixed(2)}</p>
          <p className="text-sm font-black">QR: Bs{totalQrPeriodo.toFixed(2)}</p>
        </div>

        <div className={`${totalDiferencias < 0 ? "bg-rose-600" : "bg-slate-800"} text-white p-5 rounded-3xl shadow-lg`}>
          <p className="text-xs font-bold uppercase opacity-80">Descuadre Cajas</p>
          <p className="text-2xl font-black mt-1">
            {totalDiferencias >= 0 ? "+" : ""}Bs{totalDiferencias.toFixed(2)}
          </p>
        </div>

        <div className="bg-amber-500 text-white p-5 rounded-3xl shadow-lg">
          <p className="text-xs font-bold uppercase text-amber-100">Total Planilla</p>
          <p className="text-2xl font-black mt-1">Bs{totalPagarPlanilla.toFixed(2)}</p>
        </div>
      </div>

      {/* TABLA DE CONTROL POR USUARIO */}
      {turnosPendientes.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl text-center border border-gray-100 shadow-sm">
          <p className="text-gray-500 font-bold">No hay turnos cerrados pendientes de liquidar en planilla.</p>
          <p className="text-xs text-gray-400 mt-1">Los turnos aparecerán aquí automáticamente cuando los usuarios cierren su caja.</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
            <h2 className="text-lg font-black text-gray-800 uppercase">Control por Usuario (Turnos, Ventas y Pago)</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50 text-[10px] font-black uppercase text-gray-400">
                <tr>
                  <th className="p-4">Usuario</th>
                  <th className="p-4 text-center">Turnos</th>
                  <th className="p-4 text-right">Ventas (Ef / QR)</th>
                  <th className="p-4 text-right">Compras</th>
                  <th className="p-4 text-right">Cuadre Caja</th>
                  <th className="p-4 text-right">Pago / Turno</th>
                  <th className="p-4 text-right">Bonos</th>
                  <th className="p-4 text-right">Descuentos</th>
                  <th className="p-4 text-right">Neto a Pagar</th>
                  <th className="p-4 text-center">Turnos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {resumenUsuarios.map((u) => {
                  const neto = u.cantidad_turnos * u.pago_por_turno + u.bonos - u.descuentos;
                  const abierto = usuarioExpandido === u.usuario_id;

                  return (
                    <Fragment key={u.usuario_id}>
                      <tr className="hover:bg-gray-50/80">
                        <td className="p-4 font-black text-gray-800">{u.nombre}</td>
                        <td className="p-4 text-center">
                          <span className="bg-indigo-50 text-indigo-700 font-black px-3 py-1 rounded-full text-xs">
                            {u.cantidad_turnos}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <p className="font-black text-emerald-600">Bs{u.total_ventas.toFixed(2)}</p>
                          <p className="text-[11px] text-gray-400">
                            Ef: {u.total_efectivo.toFixed(2)} | QR: {u.total_qr.toFixed(2)}
                          </p>
                        </td>
                        <td className="p-4 text-right font-bold text-rose-600">
                          Bs{u.total_compras.toFixed(2)}
                        </td>
                        <td className="p-4 text-right">
                          <span
                            className={`inline-flex items-center gap-1 font-black text-xs px-2.5 py-1 rounded-full ${
                              Math.abs(u.diferencia_caja) < 0.01
                                ? "bg-emerald-50 text-emerald-700"
                                : u.diferencia_caja < 0
                                ? "bg-rose-50 text-rose-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {Math.abs(u.diferencia_caja) < 0.01 ? (
                              <>
                                <CheckCircle2 size={14} /> Cuadrado
                              </>
                            ) : (
                              <>
                                <AlertTriangle size={14} /> {u.diferencia_caja > 0 ? "+" : ""}
                                Bs{u.diferencia_caja.toFixed(2)}
                              </>
                            )}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <input
                            type="number"
                            value={u.pago_por_turno || ""}
                            onChange={(e) =>
                              actualizarCampoUsuario(u.usuario_id, "pago_por_turno", parseFloat(e.target.value) || 0)
                            }
                            placeholder="0.00"
                            className="w-24 text-right border border-gray-200 rounded-xl px-2 py-1.5 font-bold"
                          />
                        </td>
                        <td className="p-4 text-right">
                          <input
                            type="number"
                            value={u.bonos || ""}
                            onChange={(e) =>
                              actualizarCampoUsuario(u.usuario_id, "bonos", parseFloat(e.target.value) || 0)
                            }
                            placeholder="0.00"
                            className="w-20 text-right border border-gray-200 rounded-xl px-2 py-1.5 font-bold text-emerald-700"
                          />
                        </td>
                        <td className="p-4 text-right">
                          <input
                            type="number"
                            value={u.descuentos || ""}
                            onChange={(e) =>
                              actualizarCampoUsuario(u.usuario_id, "descuentos", parseFloat(e.target.value) || 0)
                            }
                            placeholder="0.00"
                            className="w-20 text-right border border-gray-200 rounded-xl px-2 py-1.5 font-bold text-rose-700"
                          />
                        </td>
                        <td className="p-4 text-right font-black text-indigo-900 text-base">
                          Bs{neto.toFixed(2)}
                        </td>
                        <td className="p-4 text-center">
                          <button
                            onClick={() => setUsuarioExpandido(abierto ? null : u.usuario_id)}
                            className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700"
                            title="Ver turnos detallados"
                          >
                            {abierto ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          </button>
                        </td>
                      </tr>

                      {/* DESGLOSE DE CADA TURNO DEL USUARIO */}
                      {abierto && (
                        <tr>
                          <td colSpan={10} className="bg-slate-50 p-4">
                            <p className="text-xs font-black uppercase text-gray-500 mb-3">
                              Detalle de cajas/turnos de {u.nombre}
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              {u.turnos.map((t: any) => (
                                <div key={t.id} className="bg-white p-4 rounded-2xl border border-gray-200 text-xs space-y-1">
                                  <div className="flex justify-between font-black text-indigo-700">
                                    <span>Caja #{t.id}</span>
                                    <span>{new Date(t.fecha_apertura).toLocaleDateString()}</span>
                                  </div>
                                  <p className="text-gray-500">
                                    Apertura: {new Date(t.fecha_apertura).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} — Cierre:{" "}
                                    {t.fecha_cierre
                                      ? new Date(t.fecha_cierre).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                                      : "N/A"}
                                  </p>
                                  <div className="pt-2 border-t flex justify-between">
                                    <span>Ventas turno:</span>
                                    <span className="font-bold text-emerald-600">Bs{t.resumenTurno.ventas.toFixed(2)}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Esperado / Cierre:</span>
                                    <span className="font-bold">
                                      Bs{t.resumenTurno.esperado.toFixed(2)} / Bs{t.resumenTurno.declarado.toFixed(2)}
                                    </span>
                                  </div>
                                  <div className="flex justify-between font-black">
                                    <span>Diferencia:</span>
                                    <span className={t.resumenTurno.diferencia < 0 ? "text-rose-600" : "text-emerald-600"}>
                                      Bs{t.resumenTurno.diferencia.toFixed(2)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-6 bg-gray-50 border-t border-gray-100 flex flex-col md:flex-row gap-4 justify-between items-center">
            <input
              type="text"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Observaciones del cierre de planilla (opcional)..."
              className="w-full md:w-1/2 bg-white border border-gray-200 rounded-2xl px-4 py-3 text-sm"
            />
            <button
              disabled={guardando}
              onClick={() => procesarCierrePlanilla(observaciones)}
              className="w-full md:w-auto bg-indigo-600 text-white px-8 py-3.5 rounded-2xl font-black hover:bg-indigo-700 transition-all shadow-lg disabled:opacity-50"
            >
              {guardando ? "Cerrando Planilla..." : "Confirmar Cierre de Planilla"}
            </button>
          </div>
        </div>
      )}

      {/* HISTORIAL DE PLANILLAS CERRADAS */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <h3 className="text-sm font-black text-gray-800 uppercase mb-4">Historial de Planillas Cerradas</h3>
        {historialPlanillas.length === 0 ? (
          <p className="text-sm text-gray-400">Aún no hay cierres de planilla registrados.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {historialPlanillas.map((p: any) => (
              <div key={p.id} className="py-3 flex flex-wrap justify-between items-center text-sm">
                <div>
                  <span className="font-black text-gray-800">Planilla #{p.id}</span>
                  <span className="text-gray-400 ml-3 text-xs">
                    {new Date(p.fecha_inicio).toLocaleDateString()} al {new Date(p.fecha_fin).toLocaleDateString()} ({p.total_turnos} turnos)
                  </span>
                </div>
                <div className="flex gap-6 font-bold">
                  <span className="text-emerald-600">Ventas: Bs{Number(p.total_ventas_general).toFixed(2)}</span>
                  <span className="text-indigo-700">Planilla: Bs{Number(p.total_pagado_personal).toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}