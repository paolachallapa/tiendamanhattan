"use client";

import { Download, ExternalLink, Eye, X } from "lucide-react";
import {
  CajaHistorialRow,
  DetalleCategoriaCaja,
  ResumenOperacionesTurno,
  formatearEtiquetaPago,
} from "./types";
import { PdfGeneradoResult } from "./generarPdfTurno";

interface ModalDetalleTurnoProps {
  caja: CajaHistorialRow;
  detallesCategorias: DetalleCategoriaCaja[];
  resumen: ResumenOperacionesTurno;
  loadingDetalles: boolean;
  pdfPreview: PdfGeneradoResult | null;
  generandoPdf: boolean;
  onPrevisualizarPdf: () => void;
  onCerrar: () => void;
}

export default function ModalDetalleTurno({
  caja,
  detallesCategorias,
  resumen,
  loadingDetalles,
  pdfPreview,
  generandoPdf,
  onPrevisualizarPdf,
  onCerrar,
}: ModalDetalleTurnoProps) {
  const qrInicialNum = Number(caja.qr_inicial || 0);
  const montoAperturaNum = Number(caja.monto_apertura || 0);
  const efTurnoNum = Number(resumen.efectivoGeneradoTurno || 0);
  const qrTurnoNum = Number(resumen.qrGeneradoTurno || 0);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl max-w-3xl w-full p-6 md:p-8 space-y-6 shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto">
        <div className="flex justify-between items-start gap-4">
          <div>
            <h3 className="text-xl font-black text-gray-800">
              Detalles del Cierre de Caja · Turno #{caja.id}
            </h3>
            <p className="text-xs text-gray-500 font-bold mt-0.5 capitalize">
              Responsable: {caja.usuarios?.nombre || "Desconocido"} · Estado:{" "}
              <span className="uppercase">{caja.estado || "-"}</span>
              {caja.planilla_id ? ` · Planilla #${caja.planilla_id}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="bg-gray-100 hover:bg-gray-200 text-gray-600 font-black px-3.5 py-2 rounded-xl text-sm transition inline-flex items-center gap-1 cursor-pointer"
          >
            <X size={16} /> Cerrar
          </button>
        </div>

        {/* Resumen superior: Saldos acumulados */}
        <div className="bg-gray-50 p-4 rounded-2xl grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-400 font-bold block text-xs">Apertura</span>
            <span className="font-bold text-gray-700 text-xs">
              {caja.fecha_apertura ? new Date(caja.fecha_apertura).toLocaleString() : "-"}
            </span>
          </div>
          <div>
            <span className="text-gray-400 font-bold block text-xs">Cierre</span>
            <span className="font-bold text-gray-700 text-xs">
              {caja.fecha_cierre ? new Date(caja.fecha_cierre).toLocaleString() : "En curso"}
            </span>
          </div>
          <div>
            <span className="text-gray-400 font-bold block text-xs">Saldo Ef. / QR</span>
            <span className="font-black text-gray-800 text-xs tabular-nums">
              Bs {Number(caja.total_efectivo || 0).toFixed(2)} / Bs{" "}
              {Number(caja.total_qr || 0).toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-gray-400 font-bold block text-xs">Monto Cierre</span>
            <span className="font-black text-indigo-700 text-xs tabular-nums">
              {caja.monto_cierre !== null && caja.monto_cierre !== undefined
                ? `Bs ${Number(caja.monto_cierre).toFixed(2)}`
                : "-"}
            </span>
          </div>
        </div>

        {/* Inicial heredado vs Neto generado en el turno */}
        <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-500">Inicial Ef. / QR turno anterior:</span>
            <span className="font-black text-slate-800 tabular-nums">
              Bs {montoAperturaNum.toFixed(2)} / Bs {qrInicialNum.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-500">ventas del turno (Ef / QR):</span>
            <span className="font-black text-slate-900 tabular-nums">
              Bs {efTurnoNum.toFixed(2)} / Bs {qrTurnoNum.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Operaciones */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-100">
            <span className="text-[11px] font-bold text-emerald-700 block">
              Ventas ({resumen.cantidadVentas})
            </span>
            <span className="text-sm font-black text-emerald-900 tabular-nums">
              Bs {resumen.totalVentas.toFixed(2)}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-orange-50/70 border border-orange-100">
            <span className="text-[11px] font-bold text-orange-700 block">
              Compras ({resumen.cantidadCompras})
            </span>
            <span className="text-sm font-black text-orange-900 tabular-nums">
              Bs {resumen.totalCompras.toFixed(2)}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-100">
            <span className="text-[11px] font-bold text-indigo-700 block">
              Cobros Crédito ({resumen.cantidadPagosCredito})
            </span>
            <span className="text-sm font-black text-indigo-900 tabular-nums">
              Bs {resumen.totalCreditosCobrados.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Categorías */}
        <div>
          <h4 className="font-black text-gray-800 mb-3 text-sm uppercase tracking-wider">
            Desglose por Categoría
          </h4>
          {loadingDetalles ? (
            <div className="py-6 text-center text-gray-400 font-bold">
              Cargando categorías...
            </div>
          ) : detallesCategorias.length === 0 ? (
            <div className="py-6 text-center text-gray-400 font-medium bg-gray-50 rounded-2xl border border-dashed border-gray-200">
              No hay registros de categorías para este cierre de caja.
            </div>
          ) : (
            <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
              {detallesCategorias.map((cat) => (
                <div
                  key={cat.id}
                  className="p-3.5 bg-gray-50 rounded-2xl border border-gray-100 space-y-1.5"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-black text-indigo-600 uppercase text-xs tracking-wider">
                      {cat.categoria}
                    </span>
                    <span className="font-black text-blue-900 text-sm tabular-nums">
                      Total: Bs {Number(cat.total || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-700 font-black border-t border-gray-200/60 pt-1.5 tabular-nums">
                    <span>
                      Efectivo:{" "}
                      <strong className="text-green-700">
                        Bs {Number(cat.efectivo || 0).toFixed(2)}
                      </strong>
                    </span>
                    <span>
                      QR:{" "}
                      <strong className="text-orange-700">
                        Bs {Number(cat.qr || 0).toFixed(2)}
                      </strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Productos vendidos con medio de pago */}
        <div>
          <h4 className="font-black text-gray-800 mb-3 text-sm uppercase tracking-wider">
            Productos Vendidos y Medio de Pago
          </h4>
          {loadingDetalles ? (
            <div className="py-6 text-center text-gray-400 font-bold">
              Cargando productos vendidos...
            </div>
          ) : resumen.productosVendidos.length === 0 ? (
            <div className="py-6 text-center text-gray-400 font-medium bg-gray-50 rounded-2xl border border-dashed border-gray-200">
              No hay productos vendidos registrados en este turno.
            </div>
          ) : (
            <div className="max-h-56 overflow-y-auto divide-y divide-gray-100 bg-gray-50 rounded-2xl border border-gray-100 px-4">
              {resumen.productosVendidos.map((prod, idx) => {
                const badgeStyle =
                  prod.metodoPago === "QR"
                    ? "bg-indigo-100 text-indigo-700"
                    : prod.metodoPago === "Mixto"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-700";

                return (
                  <div
                    key={`${prod.categoria}-${prod.nombre}-${idx}`}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <div className="space-y-0.5">
                      <div>
                        <span className="font-bold text-gray-800">{prod.nombre}</span>
                        <span className="text-xs text-gray-500 ml-1.5">
                          (x{prod.cantidad} · Bs {prod.precioUnitario.toFixed(2)})
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-200/80 text-slate-700">
                          {prod.categoria}
                        </span>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded ${badgeStyle}`}
                        >
                          {formatearEtiquetaPago(prod)}
                        </span>
                      </div>
                    </div>
                    <span className="font-black text-gray-900 tabular-nums">
                      Bs {prod.subtotal.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Visor de PDF integrado (solo cuando se previsualiza) */}
        {pdfPreview && (
          <div className="space-y-2.5 pt-2 border-t border-gray-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                Vista previa: {pdfPreview.nombreArchivo}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={pdfPreview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl inline-flex items-center gap-1 transition"
                >
                  <ExternalLink size={13} /> Abrir en pestaña
                </a>
                <button
                  type="button"
                  onClick={pdfPreview.descargar}
                  className="text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Download size={13} /> Descargar PDF
                </button>
              </div>
            </div>
            <iframe
              src={pdfPreview.url}
              title={`Vista previa PDF Turno ${caja.id}`}
              className="w-full h-96 rounded-2xl border border-slate-200 bg-slate-100"
            />
          </div>
        )}

        {/* Acciones del pie */}
        <div className="flex flex-wrap justify-between items-center gap-3 pt-4 border-t border-gray-100">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={generandoPdf}
              onClick={onPrevisualizarPdf}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black px-5 py-3 rounded-2xl text-xs uppercase tracking-wider inline-flex items-center gap-2 transition cursor-pointer"
            >
              <Eye size={15} />
              {generandoPdf ? "Preparando vista..." : "Visualizar PDF"}
            </button>

            {pdfPreview && (
              <button
                type="button"
                onClick={pdfPreview.descargar}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-4 py-3 rounded-2xl text-xs uppercase tracking-wider inline-flex items-center gap-2 transition cursor-pointer"
              >
                <Download size={15} /> Descargar PDF
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="bg-gray-900 text-white font-bold px-6 py-3 rounded-2xl text-sm hover:bg-gray-800 transition cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}