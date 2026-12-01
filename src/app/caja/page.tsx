"use client";

import { useMemo } from "react";
import CierreCaja from "./CierreCaja";
import FormularioApertura from "./FormularioApertura";
import ReporteImpresion from "./ReporteImpresion";
import { useControlCaja } from "./hooks/useControlCaja";
import { ModalVentas, ModalDetalleFinal } from "./components/ModalesCaja";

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

  if (loading) return <div className="p-12 text-center">Cargando...</div>;
  if (!caja)
    return (
      <FormularioApertura onAbrir={abrirCaja} cargando={cargandoAccion} />
    );

  const montosIniciales = [
    { label: "Bebidas", valor: Number(caja.inicial_bebidas || 0) },
    { label: "Snacks", valor: Number(caja.inicial_snacks || 0) },
    { label: "Helados", valor: Number(caja.inicial_helados || 0) },
    { label: "Vitrina", valor: Number(caja.inicial_otros || 0) },
  ];

  const totalVentasTurno = Number(caja.totalVentas || 0);
  const totalComprasTurno = Number(caja.totalCompras || 0);
  const totalCreditosTurno =
    totalCobrosReales > 0
      ? totalCobrosReales
      : Number(caja.totalPagosCreditos || 0);
  const montoFinalTurno = Number(
    (
      Number(caja.monto_apertura || 0) +
      totalCreditosTurno +
      (totalVentasTurno - totalCreditosTurno) -
      totalComprasTurno
    ).toFixed(2)
  );

  return (
    <div className="p-8 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-8">
        <header className="mb-8 flex justify-center items-center">
          <h1 className="text-3xl font-black">Control de Caja</h1>
          <div />
        </header>

        <h2 className="text-center text-xl font-black text-indigo-600">
          montos por categoria por turno
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {montosIniciales.map((m) => (
            <div
              key={m.label}
              className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm text-center"
            >
              <p className="text-[10px] text-gray-400 font-bold uppercase">
                {m.label}
              </p>
              <p className="text-xl font-black text-indigo-600">
                Bs{m.valor.toFixed(2)}
              </p>
            </div>
          ))}
        </div>

        {/* SECCIÓN DE TARJETAS */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
          <div className="bg-blue-600 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-blue-100 font-black mt-1 text-sm">
              Monto Inicial del turno
            </p>
            <p className="text-2xl text-[15px] font-black mt-1">
              Bs{Number(caja.monto_apertura || 0).toFixed(2)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setModalVentasAbierto(true)}
            className="bg-emerald-500 p-4 rounded-3xl text-white shadow-xl text-left hover:bg-emerald-600 transition-all cursor-pointer relative group"
          >
            <span className="absolute top-2 right-3 text-[10px] bg-emerald-700/80 px-2 py-0.5 rounded-full font-bold opacity-0 group-hover:opacity-100 transition-opacity">
              Ver detalle
            </span>
            <p className="text-emerald-100 font-black mt-1 text-sm">
              Ventas Totales Turno
            </p>
            <p className="text-2xl text-[15px] font-black mt-1">
              Bs{totalVentasTurno.toFixed(2)}
            </p>
          </button>

          <div className="bg-rose-500 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-rose-100 font-black mt-1 text-sm">
              Egresos Por Turno
            </p>
            <p className="text-2xl text-[15px] font-black mt-1">
              Bs{totalComprasTurno.toFixed(2)}
            </p>
          </div>

          <div className="bg-amber-500 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-amber-100 font-black mt-1 text-sm">
              Monto Créditos Turn
            </p>
            <p className="text-2xl text-[15px] font-black mt-1">
              Bs{totalCreditosTurno.toFixed(2)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setModalDetalleAbierto(true)}
            className="bg-indigo-900 p-4 rounded-3xl text-white shadow-xl text-left hover:bg-indigo-800 transition-all cursor-pointer relative group"
          >
            <span className="absolute top-2 right-3 text-[10px] bg-indigo-700/80 px-2 py-0.5 rounded-full font-bold opacity-0 group-hover:opacity-100 transition-opacity">
              Ver detalle
            </span>
            <p className="text-indigo-200 font-black mt-1 text-sm">
              Monto Final Turno
            </p>
            <p className="text-2xl text-[15px] font-black mt-1">
              Bs{montoFinalTurno.toFixed(2)}
            </p>
          </button>
        </div>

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
        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
          <h3 className="font-black text-gray-800 mb-6 uppercase tracking-wider text-sm">
            Desglose por Categoría (Efectivo / QR)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {totalesPorCategoria.map((cat: any) => (
              <div
                key={cat.nombre}
                className="border border-gray-100 p-5 rounded-2xl hover:border-blue-200 transition-colors bg-gray-50/50"
              >
                <p className="text-xs text-indigo-600 font-black uppercase mb-2">
                  {cat.nombre}
                </p>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500 font-medium">Efectivo:</span>
                  <span className="font-bold text-gray-800">
                    Bs{Number(cat.efectivo || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-500 font-medium">QR:</span>
                  <span className="font-bold text-gray-800">
                    Bs{Number(cat.qr || 0).toFixed(2)}
                  </span>
                </div>
                <div className="border-t pt-2 flex justify-between text-base font-black">
                  <span className="text-gray-700">Total:</span>
                  <span className="text-indigo-900">
                    Bs{Number(cat.total || 0).toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* TABLAS DE DETALLES (VENTAS, COMPRAS, CRÉDITOS) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="font-black text-gray-800 mb-6 uppercase tracking-wider text-sm">
              Detalle de Ventas
            </h3>
            <div className="space-y-4">
              {items.length === 0 ? (
                <p className="text-gray-400 text-sm">
                  No hay ventas registradas.
                </p>
              ) : (
                items.map((item: any, index: number) => (
                  <div
                    key={item.id ?? index}
                    className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-xl transition-colors border-b border-gray-50 last:border-0"
                  >
                    <div>
                      <span className="font-semibold text-gray-700 block">
                        {item.nombreProducto}{" "}
                        <span className="text-xs text-gray-400 font-normal">
                          (x{item.cantidad})
                        </span>
                      </span>
                      <div className="flex gap-2 mt-1">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          Ef: Bs{Number(item.monto_efectivo || 0).toFixed(2)}
                        </span>
                        <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                          QR: Bs{Number(item.monto_qr || 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <span className="font-black text-gray-900">
                      Bs{Number(item.subtotal || 0).toFixed(2)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="font-black text-gray-800 mb-6 uppercase tracking-wider text-sm">
              Detalle de Compras
            </h3>
            <div className="space-y-4">
              {compras.length === 0 ? (
                <p className="text-gray-400 text-sm">
                  No hay compras registradas.
                </p>
              ) : (
                compras.map((item: any, index: number) => (
                  <div
                    key={item.id ?? index}
                    className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-xl transition-colors border-b border-gray-50 last:border-0"
                  >
                    <div>
                      <span className="font-semibold text-gray-700 block">
                        {item.nombreProducto}{" "}
                        <span className="text-xs text-gray-400 font-normal">
                          (x{item.cantidad})
                        </span>
                      </span>
                      <div className="flex gap-2 mt-1">
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          Ef: Bs{Number(item.monto_efectivo || 0).toFixed(2)}
                        </span>
                        <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                          QR: Bs{Number(item.monto_qr || 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <span className="font-black text-red-600">
                      -Bs{Number(item.totalItem || 0).toFixed(2)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="font-black text-gray-800 mb-6 uppercase tracking-wider text-sm">
              Detalle de Cobros de Créditos
            </h3>
            <div className="space-y-4">
              {cobrosRealesCaja.length === 0 ? (
                <p className="text-gray-400 text-sm">
                  No hay cobros de créditos registrados.
                </p>
              ) : (
                cobrosRealesCaja.map((item: any, index: number) => {
                  const montoCobrado = Number(item.monto ?? item.total ?? 0);
                  return (
                    <div
                      key={item.id ?? index}
                      className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-xl transition-colors border-b border-gray-50 last:border-0"
                    >
                      <div>
                        <span className="font-semibold text-gray-700 block">
                          {item.nombreProducto ||
                            item.producto ||
                            `Cobro #${item.id ?? index + 1}`}
                        </span>
                        <div className="flex gap-2 mt-1 items-center">
                          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                            {item.categoria || "otros"}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            Ef: Bs{Number(item.monto_efectivo || 0).toFixed(2)}
                          </span>
                          <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                            QR: Bs{Number(item.monto_qr || 0).toFixed(2)}
                          </span>
                        </div>
                      </div>
                      <span className="font-black text-gray-900">
                        Bs{montoCobrado.toFixed(2)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-1">
        <div className="sticky top-8 space-y-4">
          <CierreCaja
            cajaId={caja.id}
            totalEsperado={montoFinalTurno}
            totalesPorCategoria={totalesPorCategoria}
            onCierreExitoso={cargarDatos}
          />
          <button
            type="button"
            onClick={() => handlePrint()}
            className="w-full bg-gray-900 text-white p-4 rounded-2xl font-bold hover:bg-black transition-all"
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