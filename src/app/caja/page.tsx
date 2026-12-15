"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import CierreCaja from "./CierreCaja";
import FormularioApertura from "./FormularioApertura";
import ReporteImpresion from "./ReporteImpresion";
import { useControlCaja } from "./hooks/useControlCaja";
import { ModalVentas, ModalDetalleFinal } from "./components/ModalesCaja";

const ORDEN_CATEGORIAS = ["Bebidas", "Snacks", "Helados", "Otros"];

function canonizarCategoria(nombreRaw: any): string {
  const limpio = String(nombreRaw || "Otros").trim();
  const lower = limpio.toLowerCase();
  if (lower === "vitrina" || lower === "otros") return "Otros";
  if (lower === "bebidas") return "Bebidas";
  if (lower === "snacks") return "Snacks";
  if (lower === "helados") return "Helados";
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

function formatoBs(valor: number): string {
  return `Bs ${Number(valor || 0).toFixed(2)}`;
}

export default function ControlCajaPage() {
  const {
    caja,
    items,
    compras,
    pagosCreditos,
    totalesPorCategoria,
    loading,
    cargandoAccion,
    modalDetalleAbierto,
    setModalDetalleAbierto,
    modalVentasAbierto,
    setModalVentasAbierto,
    componentRef,
    handlePrint,
    abrirCaja,
    cargarDatos,
  } = useControlCaja();

  const [mostrarMasDetalles, setMostrarMasDetalles] = useState(false);

  const cobrosRealesCaja = useMemo(() => {
    if (!Array.isArray(pagosCreditos)) return [];
    return pagosCreditos.filter((item: any) => {
      if (caja?.id != null && item?.caja_id != null) {
        return Number(item.caja_id) === Number(caja.id);
      }
      return Number(item?.monto ?? item?.total ?? 0) > 0;
    });
  }, [pagosCreditos, caja?.id]);

  const totalCobrosReales = useMemo(() => {
    return Number(
      cobrosRealesCaja
        .reduce(
          (acc: number, item: any) =>
            acc + Number(item?.monto ?? item?.total ?? 0),
          0
        )
        .toFixed(2)
    );
  }, [cobrosRealesCaja]);

  const categoriasUnificadas = useMemo(() => {
    const mapa = new Map<
      string,
      { nombre: string; efectivo: number; qr: number; total: number }
    >();

    for (const base of ORDEN_CATEGORIAS) {
      mapa.set(base.toLowerCase(), {
        nombre: base,
        efectivo: 0,
        qr: 0,
        total: 0,
      });
    }

    for (const cat of totalesPorCategoria || []) {
      const nombreCanonico = canonizarCategoria(cat?.nombre ?? cat?.categoria);
      const key = nombreCanonico.toLowerCase();
      const actual = mapa.get(key) || {
        nombre: nombreCanonico,
        efectivo: 0,
        qr: 0,
        total: 0,
      };

      const ef = Number(cat?.efectivo || 0);
      const qr = Number(cat?.qr || 0);
      const tot =
        cat?.total !== undefined && cat?.total !== null
          ? Number(cat.total) || 0
          : ef + qr;

      mapa.set(key, {
        nombre: actual.nombre,
        efectivo: actual.efectivo + ef,
        qr: actual.qr + qr,
        total: actual.total + tot,
      });
    }

    return Array.from(mapa.values());
  }, [totalesPorCategoria]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-500 font-semibold">
        Cargando control de caja...
      </div>
    );
  }

  if (!caja) {
    return (
      <FormularioApertura onAbrir={abrirCaja} cargando={cargandoAccion} />
    );
  }

  const montosIniciales = [
    { label: "Bebidas", valor: Number(caja.inicial_bebidas || 0) },
    { label: "Snacks", valor: Number(caja.inicial_snacks || 0) },
    { label: "Helados", valor: Number(caja.inicial_helados || 0) },
    { label: "Otros / Vitrina", valor: Number(caja.inicial_otros || 0) },
  ];

  const totalVentasTurno = Number(caja.totalVentas || 0);
  const totalComprasTurno = Number(caja.totalCompras || 0);
  const totalCreditosTurno =
    totalCobrosReales > 0
      ? totalCobrosReales
      : Number(caja.totalPagosCreditos || 0);

  // QR heredado fijo desde qr_inicial (sin depender de total_qr recalculado)
  const qrTurnoActual = Number(
    Math.max(0, Number(caja.totalVentasQR || 0)).toFixed(2)
  );
  const recibidoAnteriorQr = Number(
    Math.max(
      0,
      Number(
        caja.qr_inicial !== null && caja.qr_inicial !== undefined
          ? caja.qr_inicial
          : 0
      )
    ).toFixed(2)
  );
  const qrFinalCaja = Number(
    Math.max(0, recibidoAnteriorQr + qrTurnoActual).toFixed(2)
  );

  // monto_apertura ya representa el efectivo inicial del turno
  const montoAperturaNum = Math.max(0, Number(caja.monto_apertura || 0));
  const recibidoAnteriorEf = Number(montoAperturaNum.toFixed(2));

  // Movimientos exclusivos del turno actual
  const comprasEfectivoTurno = Array.isArray(compras)
    ? compras.reduce(
        (sum: number, c: any) =>
          sum +
          (Number(c?.monto_efectivo) > 0
            ? Number(c.monto_efectivo)
            : Number(c?.monto_qr) > 0
            ? 0
            : Number(c?.totalItem || 0)),
        0
      )
    : 0;

  const efectivoTurnoActual = Number(
    (Number(caja.totalVentasEfectivo || 0) - comprasEfectivoTurno).toFixed(2)
  );

  const efectivoFinalCaja = Number(
    (recibidoAnteriorEf + efectivoTurnoActual).toFixed(2)
  );

  const montoFinalTurno = Number(
    (
      montoAperturaNum +
      totalCreditosTurno +
      (totalVentasTurno - totalCreditosTurno) -
      totalComprasTurno
    ).toFixed(2)
  );

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      <div className="lg:col-span-2 space-y-6">
        {/* ENCABEZADO */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-slate-200/70">
          <div>
            <h1 className="text-2xl lg:text-3xl font-black tracking-tight text-slate-900">
              Control de Caja
            </h1>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Turno activo · Responsable:{" "}
              <span className="font-semibold text-slate-700">
                {caja.nombreResponsable || "Usuario"}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/caja/planilla"
              className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs tracking-wide transition-all border border-amber-200 shadow-xs inline-flex items-center gap-1.5"
            >
              <FileSpreadsheet size={14} />
              Planilla
            </Link>

            <button
              type="button"
              onClick={() => setMostrarMasDetalles((prev) => !prev)}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs tracking-wide transition-all cursor-pointer border border-slate-200 shadow-xs"
            >
              {mostrarMasDetalles ? "Ocultar detalles" : "Más detalles"}
            </button>
          </div>
        </header>

        {/* 4 TARJETAS PRINCIPALES: TRASLADO ANTERIOR Y TURNO ACTUAL */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-slate-50/90 p-5 rounded-2xl border border-slate-200/80 flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Recibido turno anterior · EF
            </span>
            <p className="text-2xl font-black text-slate-800 mt-3 tabular-nums whitespace-nowrap">
              {formatoBs(recibidoAnteriorEf)}
            </p>
          </div>

          <div className="bg-slate-50/90 p-5 rounded-2xl border border-slate-200/80 flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Recibido turno anterior · QR
            </span>
            <p className="text-2xl font-black text-slate-800 mt-3 tabular-nums whitespace-nowrap">
              {formatoBs(recibidoAnteriorQr)}
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-blue-200/80 shadow-xs flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
              Efectivo turno actual
            </span>
            <p className="text-2xl font-black text-slate-900 mt-3 tabular-nums whitespace-nowrap">
              {formatoBs(efectivoTurnoActual)}
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-emerald-200/80 shadow-xs flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
              QR turno actual
            </span>
            <p className="text-2xl font-black text-slate-900 mt-3 tabular-nums whitespace-nowrap">
              {formatoBs(qrTurnoActual)}
            </p>
          </div>
        </div>

        {/* BLOQUE DESPLEGABLE CON "MÁS DETALLES" */}
        {mostrarMasDetalles && (
          <div className="space-y-6 pt-1">
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                Montos iniciales por categoría
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                {montosIniciales.map((m) => (
                  <div
                    key={m.label}
                    className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs"
                  >
                    <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wide">
                      {m.label}
                    </p>
                    <p className="text-lg font-black text-indigo-700 mt-1.5 tabular-nums whitespace-nowrap">
                      {formatoBs(m.valor)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* RESUMEN GENERAL DEL TURNO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  Monto inicial turno
                </p>
                <p className="text-lg font-black text-slate-900 mt-1.5 tabular-nums whitespace-nowrap">
                  {formatoBs(montoAperturaNum)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalVentasAbierto(true)}
                className="bg-white p-4 rounded-2xl border border-emerald-200/80 hover:border-emerald-400 shadow-xs text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-1">
                  <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wide">
                    Ventas totales
                  </p>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                    Detalle
                  </span>
                </div>
                <p className="text-lg font-black text-slate-900 mt-1.5 tabular-nums whitespace-nowrap">
                  {formatoBs(totalVentasTurno)}
                </p>
              </button>

              <div className="bg-white p-4 rounded-2xl border border-rose-200/80 shadow-xs">
                <p className="text-[11px] font-bold text-rose-600 uppercase tracking-wide">
                  Egresos turno
                </p>
                <p className="text-lg font-black text-slate-900 mt-1.5 tabular-nums whitespace-nowrap">
                  {formatoBs(totalComprasTurno)}
                </p>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-amber-200/80 shadow-xs">
                <p className="text-[11px] font-bold text-amber-600 uppercase tracking-wide">
                  Créditos turno
                </p>
                <p className="text-lg font-black text-slate-900 mt-1.5 tabular-nums whitespace-nowrap">
                  {formatoBs(totalCreditosTurno)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalDetalleAbierto(true)}
                className="bg-slate-900 p-4 rounded-2xl text-white hover:bg-slate-800 shadow-xs text-left transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1">
                  <p className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">
                    Monto final turno
                  </p>
                  <span className="text-[10px] font-bold text-slate-200 bg-white/10 px-2 py-0.5 rounded-md">
                    Ver
                  </span>
                </div>
                <p className="text-lg font-black text-white mt-1.5 tabular-nums whitespace-nowrap">
                  {formatoBs(montoFinalTurno)}
                </p>
              </button>
            </div>
          </div>
        )}

        {/* MODALES SEPARADOS */}
        <ModalVentas
          isOpen={modalVentasAbierto}
          onClose={() => setModalVentasAbierto(false)}
          caja={caja}
        />
        <ModalDetalleFinal
          isOpen={modalDetalleAbierto}
          onClose={() => setModalDetalleAbierto(false)}
          caja={caja}
        />

        {/* DESGLOSE POR CATEGORÍA */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <h3 className="font-extrabold text-slate-800 mb-4 uppercase tracking-wider text-xs">
            Desglose por Categoría (Efectivo / QR)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {categoriasUnificadas.map((cat) => (
              <div
                key={cat.nombre}
                className="border border-slate-200/70 p-4 rounded-2xl bg-slate-50/50"
              >
                <p className="text-xs text-indigo-700 font-black uppercase tracking-wide mb-2.5">
                  {cat.nombre === "Otros" ? "Otros / Vitrina" : cat.nombre}
                </p>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-500 font-medium">Efectivo:</span>
                  <span className="font-bold text-slate-800 tabular-nums">
                    {formatoBs(Number(cat.efectivo || 0))}
                  </span>
                </div>
                <div className="flex justify-between text-xs mb-2.5">
                  <span className="text-slate-500 font-medium">QR:</span>
                  <span className="font-bold text-slate-800 tabular-nums">
                    {formatoBs(Number(cat.qr || 0))}
                  </span>
                </div>
                <div className="border-t border-slate-200/80 pt-2 flex justify-between text-sm font-black">
                  <span className="text-slate-700">Total:</span>
                  <span className="text-slate-900 tabular-nums">
                    {formatoBs(Number(cat.total || 0))}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* TABLAS DE DETALLES (VENTAS, COMPRAS, CRÉDITOS) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <h3 className="font-extrabold text-slate-800 mb-4 uppercase tracking-wider text-xs">
              Detalle de Ventas
            </h3>
            <div className="space-y-3">
              {items.length === 0 ? (
                <p className="text-slate-400 text-xs font-medium py-2">
                  No hay ventas registradas.
                </p>
              ) : (
                items.map((item: any, index: number) => (
                  <div
                    key={item.id ?? index}
                    className="flex justify-between items-center py-2.5 px-3 hover:bg-slate-50 rounded-xl transition-colors border-b border-slate-100 last:border-0"
                  >
                    <div>
                      <span className="font-semibold text-slate-800 text-sm block">
                        {item.nombreProducto}{" "}
                        <span className="text-xs text-slate-400 font-normal">
                          (x{item.cantidad})
                        </span>
                      </span>
                      <div className="flex gap-2 mt-1">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md tabular-nums">
                          Ef: {formatoBs(Number(item.monto_efectivo || 0))}
                        </span>
                        <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md tabular-nums">
                          QR: {formatoBs(Number(item.monto_qr || 0))}
                        </span>
                      </div>
                    </div>
                    <span className="font-black text-slate-900 text-sm tabular-nums whitespace-nowrap">
                      {formatoBs(Number(item.subtotal || 0))}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <h3 className="font-extrabold text-slate-800 mb-4 uppercase tracking-wider text-xs">
              Detalle de Compras
            </h3>
            <div className="space-y-3">
              {compras.length === 0 ? (
                <p className="text-slate-400 text-xs font-medium py-2">
                  No hay compras registradas.
                </p>
              ) : (
                compras.map((item: any, index: number) => (
                  <div
                    key={item.id ?? index}
                    className="flex justify-between items-center py-2.5 px-3 hover:bg-slate-50 rounded-xl transition-colors border-b border-slate-100 last:border-0"
                  >
                    <div>
                      <span className="font-semibold text-slate-800 text-sm block">
                        {item.nombreProducto}{" "}
                        <span className="text-xs text-slate-400 font-normal">
                          (x{item.cantidad})
                        </span>
                      </span>
                      <div className="flex gap-2 mt-1">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md tabular-nums">
                          Ef: {formatoBs(Number(item.monto_efectivo || 0))}
                        </span>
                        <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md tabular-nums">
                          QR: {formatoBs(Number(item.monto_qr || 0))}
                        </span>
                      </div>
                    </div>
                    <span className="font-black text-rose-600 text-sm tabular-nums whitespace-nowrap">
                      -{formatoBs(Number(item.totalItem || 0))}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs md:col-span-2">
            <h3 className="font-extrabold text-slate-800 mb-4 uppercase tracking-wider text-xs">
              Detalle de Cobros de Créditos
            </h3>
            <div className="space-y-3">
              {cobrosRealesCaja.length === 0 ? (
                <p className="text-slate-400 text-xs font-medium py-2">
                  No hay cobros de créditos registrados.
                </p>
              ) : (
                cobrosRealesCaja.map((item: any, index: number) => {
                  const montoCobrado = Number(item.monto ?? item.total ?? 0);
                  return (
                    <div
                      key={item.id ?? index}
                      className="flex justify-between items-center py-2.5 px-3 hover:bg-slate-50 rounded-xl transition-colors border-b border-slate-100 last:border-0"
                    >
                      <div>
                        <span className="font-semibold text-slate-800 text-sm block">
                          {item.nombreProducto ||
                            item.producto ||
                            `Cobro #${item.id ?? index + 1}`}
                        </span>
                        <div className="flex flex-wrap gap-2 mt-1 items-center">
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                            {canonizarCategoria(item.categoria)}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md tabular-nums">
                            Ef: {formatoBs(Number(item.monto_efectivo || 0))}
                          </span>
                          <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md tabular-nums">
                            QR: {formatoBs(Number(item.monto_qr || 0))}
                          </span>
                        </div>
                      </div>
                      <span className="font-black text-slate-900 text-sm tabular-nums whitespace-nowrap">
                        {formatoBs(montoCobrado)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* COLUMNA DERECHA: CIERRE E IMPRESIÓN */}
      <div className="lg:col-span-1">
        <div className="sticky top-8 space-y-4">
          <CierreCaja
            cajaId={caja.id}
            totalEsperado={montoFinalTurno}
            totalesPorCategoria={categoriasUnificadas}
            totalEfectivoFinal={efectivoFinalCaja}
            totalQrFinal={qrFinalCaja}
            onCierreExitoso={cargarDatos}
          />
          <button
            type="button"
            onClick={() => handlePrint()}
            className="w-full bg-slate-900 text-white py-3.5 px-4 rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all cursor-pointer shadow-xs"
          >
            Imprimir Reporte
          </button>

          <ReporteImpresion
            ref={componentRef}
            caja={caja}
            items={{
              ventas: items,
              compras: compras,
              pagosCreditos: cobrosRealesCaja,
            }}
            montosIniciales={montosIniciales}
          />
        </div>
      </div>
    </div>
  );
}