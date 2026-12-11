"use client";

import { Layers } from "lucide-react";
import { MontoCategoria } from "../types";

interface Props {
  categorias: MontoCategoria[];
  etiquetaPeriodo?: string;
}

export function CategoriasPlanillaGrid({ categorias, etiquetaPeriodo }: Props) {
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-black text-gray-800 uppercase flex items-center gap-2">
          <Layers size={16} className="text-indigo-600" />
          Montos por Categoría
        </h2>
        {etiquetaPeriodo && (
          <span className="text-xs text-gray-400 font-semibold">
            {etiquetaPeriodo}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {categorias.map((cat) => (
          <div
            key={cat.categoria}
            className="rounded-2xl border border-gray-200 bg-slate-50/70 p-4 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wide text-gray-700">
                {cat.categoria}
              </span>
              <span className="text-sm font-black text-indigo-700">
                Bs{cat.total.toFixed(2)}
              </span>
            </div>
            <div className="pt-2 border-t border-gray-200/80 flex justify-between text-xs">
              <span className="text-gray-500">Efectivo:</span>
              <span className="font-bold text-teal-700">
                Bs{cat.efectivo.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">QR:</span>
              <span className="font-bold text-cyan-700">
                Bs{cat.qr.toFixed(2)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}