"use client";

import { Printer, X } from "lucide-react";
import { PlanillaSnapshot } from "../types";

interface Props {
  snapshot: PlanillaSnapshot | null;
  onClose: () => void;
}

export function ReportePlanillaImprimible({ snapshot, onClose }: Props) {
  if (!snapshot) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-gray-200 p-6 md:p-8 space-y-6 my-auto print:shadow-none print:border-none print:rounded-none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4 print:hidden">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600">
              COMPROBANTE DE PLANILLA
            </span>
            <h2 className="text-xl font-black text-gray-900">
              {snapshot.planillaId
                ? `Planilla #${snapshot.planillaId}`
                : "Cierre de Planilla Reciente"}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer size={15} />
              Imprimir / Guardar PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 p-2.5 rounded-xl cursor-pointer"
              title="Cerrar"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-gray-100">
          <div>
            <p className="text-gray-400 font-bold uppercase text-[10px]">Inicio</p>
            <p className="font-bold text-gray-800 mt-0.5">
              {new Date(snapshot.fechaInicio).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-gray-400 font-bold uppercase text-[10px]">Cierre</p>
            <p className="font-bold text-gray-800 mt-0.5">
              {new Date(snapshot.fechaCierre).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-gray-400 font-bold uppercase text-[10px]">Turnos</p>
            <p className="font-bold text-gray-800 mt-0.5">{snapshot.totalTurnos}</p>
          </div>
          <div>
            <p className="text-gray-400 font-bold uppercase text-[10px]">Total Planilla</p>
            <p className="font-black text-indigo-700 mt-0.5">
              Bs{snapshot.totalPagadoPersonal.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl border border-gray-200">
            <p className="text-[10px] font-black uppercase text-gray-400">
              Ventas Totales
            </p>
            <p className="text-lg font-black text-emerald-700 mt-0.5">
              Bs{snapshot.totalVentas.toFixed(2)}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl border border-gray-200">
            <p className="text-[10px] font-black uppercase text-gray-400">
              Total Efectivo
            </p>
            <p className="text-lg font-black text-teal-700 mt-0.5">
              Bs{snapshot.totalEfectivo.toFixed(2)}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl border border-gray-200">
            <p className="text-[10px] font-black uppercase text-gray-400">
              Total QR
            </p>
            <p className="text-lg font-black text-cyan-700 mt-0.5">
              Bs{snapshot.totalQr.toFixed(2)}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl border border-gray-200">
            <p className="text-[10px] font-black uppercase text-gray-400">
              Descuadre
            </p>
            <p className="text-lg font-black text-gray-800 mt-0.5">
              Bs{snapshot.totalDiferencias.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-black uppercase text-gray-600">
            Montos por Categoría
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {snapshot.categorias.map((c) => (
              <div
                key={c.categoria}
                className="p-3 rounded-2xl border border-gray-200 text-xs space-y-1"
              >
                <div className="flex justify-between font-black text-gray-800">
                  <span>{c.categoria}</span>
                  <span>Bs{c.total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Ef: Bs{c.efectivo.toFixed(2)}</span>
                  <span>QR: Bs{c.qr.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-black uppercase text-gray-600">
            Detalle por Usuario
          </h3>
          <div className="overflow-x-auto border border-gray-200 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-[10px] font-black uppercase text-gray-400">
                <tr>
                  <th className="p-3">Usuario</th>
                  <th className="p-3 text-center">Turnos</th>
                  <th className="p-3 text-right">Ventas</th>
                  <th className="p-3 text-right">Ef / QR</th>
                  <th className="p-3 text-right">Pago/Turno</th>
                  <th className="p-3 text-right">Bonos/Desc</th>
                  <th className="p-3 text-right">Neto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {snapshot.usuarios.map((u) => (
                  <tr key={u.usuario_id}>
                    <td className="p-3 font-bold text-gray-800">{u.nombre}</td>
                    <td className="p-3 text-center">{u.cantidad_turnos}</td>
                    <td className="p-3 text-right font-bold">
                      Bs{u.total_ventas.toFixed(2)}
                    </td>
                    <td className="p-3 text-right text-gray-600">
                      Bs{u.total_efectivo.toFixed(2)} / Bs{u.total_qr.toFixed(2)}
                    </td>
                    <td className="p-3 text-right">
                      Bs{u.pago_por_turno.toFixed(2)}
                    </td>
                    <td className="p-3 text-right">
                      +Bs{u.bonos.toFixed(2)} / -Bs{u.descuentos.toFixed(2)}
                    </td>
                    <td className="p-3 text-right font-black text-indigo-700">
                      Bs{u.neto.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {snapshot.observacionesLimpias && (
          <div className="text-xs bg-amber-50/70 border border-amber-200/70 rounded-2xl p-3.5 text-gray-700">
            <span className="font-black uppercase text-[10px] text-amber-800 block mb-0.5">
              Observaciones
            </span>
            {snapshot.observacionesLimpias}
          </div>
        )}
      </div>
    </div>
  );
}