"use client";

import { useMemo } from "react";
import { Download, Eye, X } from "lucide-react";
import { MontoCategoria, PlanillaSnapshot } from "../types";
import {
  generarPdfPlanillaCierre,
  ItemInventarioPlanillaPdf,
} from "../utils/generarPdfPlanilla";

type PlanillaSnapshotConInventario = PlanillaSnapshot & {
  inventario?: ItemInventarioPlanillaPdf[];
};

interface Props {
  snapshot: PlanillaSnapshotConInventario | null;
  onClose: () => void;
}

function formatoBs(valor: unknown): string {
  return `Bs ${Number(valor || 0).toFixed(2)}`;
}

function formatoFechaSegura(fecha: unknown): string {
  if (!fecha) return "—";
  const parsed = new Date(String(fecha));
  if (Number.isNaN(parsed.getTime())) return String(fecha);
  return parsed.toLocaleString();
}

function formatoFechaCorta(fecha: unknown): string {
  const parsed = fecha ? new Date(String(fecha)) : new Date();
  const fechaValida = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const dia = String(fechaValida.getDate()).padStart(2, "0");
  const mes = String(fechaValida.getMonth() + 1).padStart(2, "0");
  const anio = fechaValida.getFullYear();
  return `${dia}/${mes}/${anio}`;
}

function consolidarCategoriasConVitrina(
  categorias: MontoCategoria[] = []
): MontoCategoria[] {
  const baseOrden = ["Bebidas", "Snacks", "Helados", "Otros"];
  const mapa = new Map<string, MontoCategoria>();

  for (const nombre of baseOrden) {
    mapa.set(nombre, {
      categoria: nombre,
      efectivo: 0,
      qr: 0,
      total: 0,
    });
  }

  for (const item of categorias) {
    const rawCat = String(item.categoria || "Otros").trim();
    const esVitrinaOOtros =
      rawCat.toLowerCase() === "vitrina" || rawCat.toLowerCase() === "otros";
    const clave = esVitrinaOOtros
      ? "Otros"
      : baseOrden.find((b) => b.toLowerCase() === rawCat.toLowerCase()) ||
        rawCat;

    const actual = mapa.get(clave) || {
      categoria: clave,
      efectivo: 0,
      qr: 0,
      total: 0,
    };

    const ef = Number(item.efectivo || 0);
    const qr = Number(item.qr || 0);
    const tot = Number(item.total ?? ef + qr);

    mapa.set(clave, {
      categoria: clave,
      efectivo: actual.efectivo + ef,
      qr: actual.qr + qr,
      total: actual.total + tot,
    });
  }

  return Array.from(mapa.values());
}

export function ReportePlanillaImprimible({ snapshot, onClose }: Props) {
  const categoriasConsolidadas = useMemo(
    () => consolidarCategoriasConVitrina(snapshot?.categorias || []),
    [snapshot?.categorias]
  );

  if (!snapshot) return null;

  const fechaCierreRef = snapshot.fechaCierre || snapshot.fechaFin;
  const fechaCierreTexto = formatoFechaCorta(fechaCierreRef);

  const snapshotConsolidado: PlanillaSnapshotConInventario = {
    ...snapshot,
    categorias: categoriasConsolidadas,
  };

  return (
    <div
      id="reporte-planilla-imprimible-root"
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 p-6 md:p-8 space-y-6 my-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600">
              COMPROBANTE DE PLANILLA
            </span>
            <h2 className="text-xl font-black text-slate-900">
              {fechaCierreRef
                ? `Planilla ${fechaCierreTexto}`
                : "Cierre de Planilla Reciente"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                generarPdfPlanillaCierre(snapshotConsolidado, "visualizar")
              }
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 transition cursor-pointer"
            >
              <Eye size={15} />
              Ver PDF
            </button>
            <button
              type="button"
              onClick={() =>
                generarPdfPlanillaCierre(snapshotConsolidado, "descargar")
              }
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 transition cursor-pointer"
            >
              <Download size={15} />
              Descargar PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2.5 rounded-xl transition cursor-pointer"
              title="Cerrar"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
          <div>
            <p className="text-slate-400 font-bold uppercase text-[10px]">
              Inicio
            </p>
            <p className="font-bold text-slate-800 mt-0.5">
              {formatoFechaSegura(snapshot.fechaInicio)}
            </p>
          </div>
          <div>
            <p className="text-slate-400 font-bold uppercase text-[10px]">
              Cierre
            </p>
            <p className="font-bold text-slate-800 mt-0.5">
              {formatoFechaSegura(snapshot.fechaCierre)}
            </p>
          </div>
          <div>
            <p className="text-slate-400 font-bold uppercase text-[10px]">
              Turnos
            </p>
            <p className="font-bold text-slate-800 mt-0.5 tabular-nums">
              {Number(snapshot.totalTurnos || 0)}
            </p>
          </div>
          <div>
            <p className="text-slate-400 font-bold uppercase text-[10px]">
              Total Planilla
            </p>
            <p className="font-black text-indigo-700 mt-0.5 tabular-nums whitespace-nowrap">
              {formatoBs(snapshot.totalPagadoPersonal)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl border border-slate-200/80">
            <p className="text-[10px] font-black uppercase text-slate-400">
              Ventas Totales
            </p>
            <p className="text-lg font-black text-emerald-700 mt-0.5 tabular-nums whitespace-nowrap">
              {formatoBs(snapshot.totalVentas)}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl border border-slate-200/80">
            <p className="text-[10px] font-black uppercase text-slate-400">
              Total Efectivo
            </p>
            <p className="text-lg font-black text-teal-700 mt-0.5 tabular-nums whitespace-nowrap">
              {formatoBs(snapshot.totalEfectivo)}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl border border-slate-200/80">
            <p className="text-[10px] font-black uppercase text-slate-400">
              Total QR
            </p>
            <p className="text-lg font-black text-cyan-700 mt-0.5 tabular-nums whitespace-nowrap">
              {formatoBs(snapshot.totalQr)}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl border border-slate-200/80">
            <p className="text-[10px] font-black uppercase text-slate-400">
              Descuadre
            </p>
            <p className="text-lg font-black text-slate-800 mt-0.5 tabular-nums whitespace-nowrap">
              {formatoBs(snapshot.totalDiferencias)}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-black uppercase text-slate-600">
            Montos por Categoría
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {categoriasConsolidadas.map((c) => (
              <div
                key={c.categoria}
                className="p-3 rounded-2xl border border-slate-200/80 text-xs space-y-1"
              >
                <div className="flex justify-between gap-2 font-black text-slate-800">
                  <span>{c.categoria}</span>
                  <span className="tabular-nums whitespace-nowrap">
                    {formatoBs(c.total)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 text-slate-500 tabular-nums">
                  <span>Ef: {formatoBs(c.efectivo)}</span>
                  <span>QR: {formatoBs(c.qr)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-black uppercase text-slate-600">
            Detalle por Usuario
          </h3>
          <div className="overflow-x-auto border border-slate-200/80 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-400">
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
              <tbody className="divide-y divide-slate-100">
                {(snapshot.usuarios || []).map((u) => (
                  <tr key={u.usuario_id}>
                    <td className="p-3 font-bold text-slate-800">{u.nombre}</td>
                    <td className="p-3 text-center tabular-nums">
                      {Number(u.cantidad_turnos || 0)}
                    </td>
                    <td className="p-3 text-right font-bold tabular-nums whitespace-nowrap">
                      {formatoBs(u.total_ventas)}
                    </td>
                    <td className="p-3 text-right text-slate-600 tabular-nums whitespace-nowrap">
                      {formatoBs(u.total_efectivo)} / {formatoBs(u.total_qr)}
                    </td>
                    <td className="p-3 text-right tabular-nums whitespace-nowrap">
                      {formatoBs(u.pago_por_turno)}
                    </td>
                    <td className="p-3 text-right tabular-nums whitespace-nowrap">
                      +{formatoBs(u.bonos)} / -{formatoBs(u.descuentos)}
                    </td>
                    <td className="p-3 text-right font-black text-indigo-700 tabular-nums whitespace-nowrap">
                      {formatoBs(u.neto)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {snapshot.observacionesLimpias && (
          <div className="text-xs bg-amber-50/70 border border-amber-200/70 rounded-2xl p-3.5 text-slate-700">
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