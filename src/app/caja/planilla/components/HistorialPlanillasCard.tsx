"use client";

import { FileText } from "lucide-react";

interface Props {
  historialPlanillas: any[];
  onVerPlanilla: (planilla: any) => void;
}

function formatoFechaCorta(fecha: unknown): string {
  if (!fecha) return "—";
  const parsed = new Date(String(fecha));
  if (Number.isNaN(parsed.getTime())) return String(fecha);
  const dia = String(parsed.getDate()).padStart(2, "0");
  const mes = String(parsed.getMonth() + 1).padStart(2, "0");
  const anio = parsed.getFullYear();
  return `${dia}/${mes}/${anio}`;
}

export function HistorialPlanillasCard({
  historialPlanillas,
  onVerPlanilla,
}: Props) {
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
      <h3 className="text-sm font-black text-gray-800 uppercase mb-4">
        Historial de Planillas Cerradas
      </h3>
      {historialPlanillas.length === 0 ? (
        <p className="text-sm text-gray-400">
          Aún no hay cierres de planilla registrados.
        </p>
      ) : (
        <div className="divide-y divide-gray-100">
          {historialPlanillas.map((p: any) => {
            const fechaCierreRef = p.fecha_cierre || p.fecha_fin;
            const tituloFecha = formatoFechaCorta(fechaCierreRef);

            return (
              <div
                key={p.id}
                className="py-3 flex flex-wrap justify-between items-center gap-3 text-sm"
              >
                <div>
                  <span className="font-black text-gray-800">
                    Planilla {tituloFecha}
                  </span>
                  <span className="text-gray-400 ml-3 text-xs">
                    {new Date(p.fecha_inicio).toLocaleDateString()} al{" "}
                    {new Date(p.fecha_fin).toLocaleDateString()} ({p.total_turnos}{" "}
                    turnos)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 font-bold">
                  <span className="text-teal-700">
                    Ef: Bs{Number(p.total_efectivo_general || 0).toFixed(2)}
                  </span>
                  <span className="text-cyan-700">
                    QR: Bs{Number(p.total_qr_general || 0).toFixed(2)}
                  </span>
                  <span className="text-emerald-600">
                    Ventas: Bs{Number(p.total_ventas_general || 0).toFixed(2)}
                  </span>
                  <span className="text-indigo-700">
                    Planilla: Bs{Number(p.total_pagado_personal || 0).toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onVerPlanilla(p)}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText size={14} />
                    Ver / PDF
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}