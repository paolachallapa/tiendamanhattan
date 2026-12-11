"use client";

export interface MovimientoPlanillaItem {
  id: string | number;
  fecha: string;
  titulo: string;
  detalle?: string;
  medio: "Efectivo" | "QR" | "Mixto";
  importe: number;
  turnoLabel: string;
  responsable: string;
}

interface Props {
  movimientos: MovimientoPlanillaItem[];
  onVerPdf?: () => void;
}

export function MovimientosPlanillaCard({ movimientos, onVerPdf }: Props) {
  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-gray-800">
            Movimientos de la planilla actual
          </h2>
          <p className="text-xs text-gray-400">
            {movimientos.length} movimientos registrados en los turnos del periodo
          </p>
        </div>

        {onVerPdf && (
          <button
            type="button"
            onClick={onVerPdf}
            className="border border-gray-200 hover:bg-gray-50 text-gray-800 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            Ver / Imprimir PDF
          </button>
        )}
      </div>

      {movimientos.length === 0 ? (
        <p className="text-sm text-gray-400 py-4 text-center">
          No hay movimientos registrados todavía en este periodo.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] font-black uppercase text-gray-400">
                <th className="py-2.5 pr-3">Fecha / Hora</th>
                <th className="py-2.5 px-3">Movimiento / Producto</th>
                <th className="py-2.5 px-3">Medio</th>
                <th className="py-2.5 px-3 text-right">Importe</th>
                <th className="py-2.5 px-3">Turno</th>
                <th className="py-2.5 pl-3">Responsable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {movimientos.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-3 text-gray-500 whitespace-nowrap">
                    {new Date(m.fecha).toLocaleString([], {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-bold text-gray-800">{m.titulo}</p>
                    {m.detalle && (
                      <p className="text-[11px] text-gray-400">{m.detalle}</p>
                    )}
                  </td>
                  <td className="py-3 px-3 text-gray-600 font-semibold">
                    {m.medio}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-black whitespace-nowrap ${
                      m.importe >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {m.importe >= 0 ? "+" : "-"}Bs{Math.abs(m.importe).toFixed(2)}
                  </td>
                  <td className="py-3 px-3 text-gray-600">{m.turnoLabel}</td>
                  <td className="py-3 pl-3 font-semibold text-gray-800">
                    {m.responsable}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}