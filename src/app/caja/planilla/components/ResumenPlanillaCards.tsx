"use client";

import { Banknote, QrCode } from "lucide-react";

interface Props {
  turnosCerrados: number;
  totalVentas: number;
  totalEfectivo: number;
  totalQr: number;
  totalDiferencias: number;
  totalPlanilla: number;
}

export function ResumenPlanillaCards({
  turnosCerrados,
  totalVentas,
  totalEfectivo,
  totalQr,
  totalDiferencias,
  totalPlanilla,
}: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
      <div className="bg-indigo-600 text-white p-5 rounded-3xl shadow-lg">
        <p className="text-xs font-bold uppercase text-indigo-200">
          Turnos Cerrados
        </p>
        <p className="text-2xl font-black mt-1">{turnosCerrados}</p>
      </div>

      <div className="bg-emerald-600 text-white p-5 rounded-3xl shadow-lg">
        <p className="text-xs font-bold uppercase text-emerald-100">
          Ventas Totales
        </p>
        <p className="text-2xl font-black mt-1">Bs{totalVentas.toFixed(2)}</p>
      </div>

      <div className="bg-teal-600 text-white p-5 rounded-3xl shadow-lg">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase text-teal-100">
            Total Efectivo
          </p>
          <Banknote size={16} className="text-teal-100" />
        </div>
        <p className="text-2xl font-black mt-1">Bs{totalEfectivo.toFixed(2)}</p>
      </div>

      <div className="bg-cyan-700 text-white p-5 rounded-3xl shadow-lg">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase text-cyan-100">
            Total QR
          </p>
          <QrCode size={16} className="text-cyan-100" />
        </div>
        <p className="text-2xl font-black mt-1">Bs{totalQr.toFixed(2)}</p>
      </div>

      <div
        className={`${
          totalDiferencias < 0 ? "bg-rose-600" : "bg-slate-800"
        } text-white p-5 rounded-3xl shadow-lg`}
      >
        <p className="text-xs font-bold uppercase opacity-80">
          Descuadre Cajas
        </p>
        <p className="text-2xl font-black mt-1">
          {totalDiferencias >= 0 ? "+" : ""}Bs{totalDiferencias.toFixed(2)}
        </p>
      </div>

      <div className="bg-amber-500 text-white p-5 rounded-3xl shadow-lg">
        <p className="text-xs font-bold uppercase text-amber-100">
          Total Planilla
        </p>
        <p className="text-2xl font-black mt-1">Bs{totalPlanilla.toFixed(2)}</p>
      </div>
    </div>
  );
}