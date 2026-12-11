"use client";

import { Fragment, useState } from "react";
import { ChevronDown, ChevronUp, CheckCircle2, AlertTriangle } from "lucide-react";

interface Props {
  resumenUsuarios: any[];
  observaciones: string;
  guardando: boolean;
  onChangeObservaciones: (val: string) => void;
  onActualizarCampo: (usuarioId: string, campo: string, valor: number) => void;
  onConfirmarCierre: () => void;
}

export function TablaUsuariosPlanilla({
  resumenUsuarios,
  observaciones,
  guardando,
  onChangeObservaciones,
  onActualizarCampo,
  onConfirmarCierre,
}: Props) {
  const [usuarioExpandido, setUsuarioExpandido] = useState<string | null>(null);

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center">
        <h2 className="text-lg font-black text-gray-800 uppercase">
          Control por Usuario (Turnos, Ventas y Pago)
        </h2>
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
            {resumenUsuarios.map((u: any) => {
              const neto =
                (Number(u.cantidad_turnos) || 0) *
                  (Number(u.pago_por_turno) || 0) +
                (Number(u.bonos) || 0) -
                (Number(u.descuentos) || 0);
              const abierto = usuarioExpandido === u.usuario_id;
              const dif = Number(u.diferencia_caja) || 0;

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
                      <p className="font-black text-emerald-600">
                        Bs{(Number(u.total_ventas) || 0).toFixed(2)}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        Ef: {(Number(u.total_efectivo) || 0).toFixed(2)} | QR:{" "}
                        {(Number(u.total_qr) || 0).toFixed(2)}
                      </p>
                    </td>
                    <td className="p-4 text-right font-bold text-rose-600">
                      Bs{(Number(u.total_compras) || 0).toFixed(2)}
                    </td>
                    <td className="p-4 text-right">
                      <span
                        className={`inline-flex items-center gap-1 font-black text-xs px-2.5 py-1 rounded-full ${
                          Math.abs(dif) < 0.01
                            ? "bg-emerald-50 text-emerald-700"
                            : dif < 0
                            ? "bg-rose-50 text-rose-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {Math.abs(dif) < 0.01 ? (
                          <>
                            <CheckCircle2 size={14} /> Cuadrado
                          </>
                        ) : (
                          <>
                            <AlertTriangle size={14} /> {dif > 0 ? "+" : ""}Bs
                            {dif.toFixed(2)}
                          </>
                        )}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <input
                        type="number"
                        value={u.pago_por_turno || ""}
                        onChange={(e) =>
                          onActualizarCampo(
                            u.usuario_id,
                            "pago_por_turno",
                            parseFloat(e.target.value) || 0
                          )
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
                          onActualizarCampo(
                            u.usuario_id,
                            "bonos",
                            parseFloat(e.target.value) || 0
                          )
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
                          onActualizarCampo(
                            u.usuario_id,
                            "descuentos",
                            parseFloat(e.target.value) || 0
                          )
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
                        type="button"
                        onClick={() =>
                          setUsuarioExpandido(abierto ? null : u.usuario_id)
                        }
                        className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer"
                        title="Ver turnos detallados"
                      >
                        {abierto ? (
                          <ChevronUp size={16} />
                        ) : (
                          <ChevronDown size={16} />
                        )}
                      </button>
                    </td>
                  </tr>

                  {abierto && (
                    <tr>
                      <td colSpan={10} className="bg-slate-50 p-4">
                        <p className="text-xs font-black uppercase text-gray-500 mb-3">
                          Detalle de cajas/turnos de {u.nombre}
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {(u.turnos || []).map((t: any) => (
                            <div
                              key={t.id}
                              className="bg-white p-4 rounded-2xl border border-gray-200 text-xs space-y-1"
                            >
                              <div className="flex justify-between font-black text-indigo-700">
                                <span>Caja #{t.id}</span>
                                <span>
                                  {new Date(t.fecha_apertura).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-gray-500">
                                Apertura:{" "}
                                {new Date(t.fecha_apertura).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}{" "}
                                — Cierre:{" "}
                                {t.fecha_cierre
                                  ? new Date(t.fecha_cierre).toLocaleTimeString([], {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })
                                  : "N/A"}
                              </p>
                              <div className="pt-2 border-t flex justify-between">
                                <span>Ventas turno:</span>
                                <span className="font-bold text-emerald-600">
                                  Bs{(Number(t.resumenTurno?.ventas) || 0).toFixed(2)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span>Esperado / Cierre:</span>
                                <span className="font-bold">
                                  Bs{(Number(t.resumenTurno?.esperado) || 0).toFixed(2)}{" "}
                                  / Bs
                                  {(Number(t.resumenTurno?.declarado) || 0).toFixed(2)}
                                </span>
                              </div>
                              <div className="flex justify-between font-black">
                                <span>Diferencia:</span>
                                <span
                                  className={
                                    (Number(t.resumenTurno?.diferencia) || 0) < 0
                                      ? "text-rose-600"
                                      : "text-emerald-600"
                                  }
                                >
                                  Bs{(Number(t.resumenTurno?.diferencia) || 0).toFixed(2)}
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
          onChange={(e) => onChangeObservaciones(e.target.value)}
          placeholder="Observaciones del cierre de planilla (opcional)..."
          className="w-full md:w-1/2 bg-white border border-gray-200 rounded-2xl px-4 py-3 text-sm"
        />
        <button
          type="button"
          disabled={guardando}
          onClick={onConfirmarCierre}
          className="w-full md:w-auto bg-indigo-600 text-white px-8 py-3.5 rounded-2xl font-black hover:bg-indigo-700 transition-all shadow-lg disabled:opacity-50 cursor-pointer"
        >
          {guardando ? "Cerrando Planilla..." : "Confirmar Cierre y Generar PDF"}
        </button>
      </div>
    </div>
  );
}