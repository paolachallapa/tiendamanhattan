"use client";

import { Eye, RefreshCw } from "lucide-react";
import { useHistorialCaja } from "./useHistorialCaja";
import ModalDetalleTurno from "./ModalDetalleTurno";

export default function HistorialCajaPage() {
  const {
    historial,
    loading,
    errorMsg,
    cajaSeleccionada,
    detallesCategorias,
    resumenTurno,
    loadingDetalles,
    pdfPreview,
    generandoPdfId,
    cargarHistorial,
    abrirModalTurno,
    previsualizarPdfActual,
    cerrarModal,
  } = useHistorialCaja();

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-gray-800">
            Historial de Aperturas y Cierres
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Consulta turnos por usuario, revisa productos y medios de pago, y previsualiza el PDF antes de descargar.
          </p>
        </div>

        <button
          type="button"
          onClick={cargarHistorial}
          className="bg-indigo-50 text-indigo-600 px-4 py-2.5 rounded-2xl font-bold text-xs hover:bg-indigo-100 transition inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw size={14} /> Actualizar
        </button>
      </header>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-400 font-bold">Cargando historial...</div>
        ) : errorMsg ? (
          <div className="p-12 text-center text-rose-600 font-bold">Error: {errorMsg}</div>
        ) : historial.length === 0 ? (
          <div className="p-12 text-center text-gray-400 font-bold">
            No hay registros de caja aún.
          </div>
        ) : (
          <div className="max-h-[68vh] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-gray-50 z-10 shadow-sm">
                <tr className="border-b border-gray-100 text-xs font-black text-gray-400 uppercase tracking-wider">
                  <th className="p-4">Responsable</th>
                  <th className="p-4">Estado / Planilla</th>
                  <th className="p-4">Apertura</th>
                  <th className="p-4">Cierre</th>
                  <th className="p-4 text-right">Monto Inicial</th>
                  <th className="p-4 text-right">Monto QR</th>
                  <th className="p-4 text-right">Monto Efectivo</th>
                  <th className="p-4 text-right">Monto Final</th>
                  <th className="p-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-gray-700 text-sm">
                {historial.map((c) => {
                  const idStr = String(c.id);
                  const nombreResponsable = c.usuarios?.nombre || "Desconocido";
                  const fechaApertura = c.fecha_apertura
                    ? new Date(c.fecha_apertura).toLocaleString()
                    : "-";
                  const fechaCierre = c.fecha_cierre
                    ? new Date(c.fecha_cierre).toLocaleString()
                    : "En curso";
                  const preparandoEste = generandoPdfId === c.id;

                  return (
                    <tr
                      key={idStr}
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="p-4 font-bold text-gray-800 capitalize">
                        <div>{nombreResponsable}</div>
                        <span className="text-[11px] text-gray-400 font-semibold">
                          Turno #{c.id}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                              c.estado === "abierta"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {c.estado}
                          </span>
                          {c.planilla_id && (
                            <span className="text-[11px] font-bold text-indigo-600">
                              Planilla #{c.planilla_id}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-xs text-gray-500">{fechaApertura}</td>
                      <td className="p-4 text-xs text-gray-500">{fechaCierre}</td>
                      <td className="p-4 text-right font-black text-gray-800 tabular-nums">
                        Bs {Number(c.monto_apertura || 0).toFixed(2)}
                      </td>
                      <td className="p-4 text-right font-black text-gray-800 tabular-nums">
                        Bs {Number(c.total_qr || 0).toFixed(2)}
                      </td>
                      <td className="p-4 text-right font-black text-gray-800 tabular-nums">
                        Bs {Number(c.total_efectivo || 0).toFixed(2)}
                      </td>
                      <td className="p-4 text-right font-black text-indigo-900 tabular-nums">
                        {c.monto_cierre !== null && c.monto_cierre !== undefined
                          ? `Bs ${Number(c.monto_cierre).toFixed(2)}`
                          : "-"}
                      </td>
                      <td className="p-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirModalTurno(c, false)}
                            className="bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-bold px-3 py-2 rounded-xl text-xs transition cursor-pointer"
                          >
                            Detalles
                          </button>
                          <button
                            type="button"
                            disabled={preparandoEste}
                            onClick={() => abrirModalTurno(c, true)}
                            title="Previsualizar PDF antes de descargar"
                            className="bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 font-bold px-3 py-2 rounded-xl text-xs transition inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye size={13} />
                            {preparandoEste ? "..." : "Ver PDF"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {cajaSeleccionada && (
        <ModalDetalleTurno
          caja={cajaSeleccionada}
          detallesCategorias={detallesCategorias}
          resumen={resumenTurno}
          loadingDetalles={loadingDetalles}
          pdfPreview={pdfPreview}
          generandoPdf={generandoPdfId === cajaSeleccionada.id}
          onPrevisualizarPdf={previsualizarPdfActual}
          onCerrar={cerrarModal}
        />
      )}
    </div>
  );
}