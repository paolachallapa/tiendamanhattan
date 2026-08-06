"use client";
import { useEffect, useState, useRef } from "react";
import { supabase } from "../../lib/supabase";
import { useReactToPrint } from "react-to-print";
import CierreCaja from "./CierreCaja";
import ReporteImpresion from "./ReporteImpresion";

export default function ControlCajaPage() {
  const [caja, setCaja] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [compras, setCompras] = useState<any[]>([]);
  const [pagosCreditos, setPagosCreditos] = useState<any[]>([]);
  const [totalesPorCategoria, setTotalesPorCategoria] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cargandoAccion, setCargandoAccion] = useState(false);
  const [montoAperturaInput, setMontoAperturaInput] = useState("");
  const componentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: componentRef });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data: cajaData } = await supabase
      .from("caja")
      .select(
        `
        *,
        usuarios ( nombre ) 
      `
      )
      .eq("responsable_id", user.id)
      .eq("estado", "abierta")
      .maybeSingle();

    if (cajaData) {
      const nombreResponsable = (cajaData.usuarios as any)?.nombre || "Usuario";

      const { data: itemsData } = await supabase
        .from("detalle_ventas")
        .select(
          `
          cantidad, 
          precio_unitario, 
          ventas!inner ( id, caja_id, monto_efectivo, monto_qr ), 
          productos ( nombre, categoria )
        `
        )
        .eq("ventas.caja_id", cajaData.id);

      const itemsConNombre =
        itemsData?.map((item) => ({
          ...item,
          nombreProducto:
            (item.productos as any)?.nombre || "Producto desconocido",
          categoria: (item.productos as any)?.categoria || "Sin categoría",
          monto_efectivo: (item.ventas as any)?.monto_efectivo || 0,
          monto_qr: (item.ventas as any)?.monto_qr || 0,
        })) || [];

      // 1. Obtener pagos de créditos con detalles de productos y categorías
      const { data: pagosCreditosData, error: errorPagos } = await supabase
        .from("pagos_creditos")
        .select(
          `
          id,
          total,
          monto_efectivo,
          monto_qr,
          creditos (
            detalle_creditos (
              cantidad,
              precio_unitario,
              productos (nombre, categoria)
            )
          )
        `
        )
        .eq("caja_id", cajaData.id);

      if (errorPagos) {
        console.error("Error al cargar pagos:", errorPagos);
      }

      // 2. Procesar los datos para obtener una lista plana
      const pagosDetallados =
        pagosCreditosData?.flatMap((p) =>
          (p.creditos as any)?.detalle_creditos.map((d: any) => ({
            nombreProducto: d.productos?.nombre || "Producto",
            categoria: d.productos?.categoria || "Sin categoría",
            monto: d.cantidad * d.precio_unitario,
            monto_efectivo: p.monto_efectivo || 0,
            monto_qr: p.monto_qr || 0,
          }))
        ) || [];

      // 3. Suma total de los pagos realizados en esta caja
      const totalPagosCreditos =
        pagosCreditosData?.reduce(
          (acc, p) => acc + (Number(p.total) || 0),
          0
        ) || 0;

      // Compras
      const { data: comprasData } = await supabase
        .from("detalle_compras")
        .select(
          `
          cantidad, 
          costo_unitario, 
          compras!inner ( caja_id, monto_efectivo, monto_qr ), 
          productos ( nombre )
        `
        )
        .eq("compras.caja_id", cajaData.id);

      const comprasConNombre =
        comprasData?.map((item) => ({
          ...item,
          nombreProducto: (item.productos as any)?.nombre || "Compra externa",
          totalItem: item.cantidad * item.costo_unitario,
          monto_efectivo: (item.compras as any)?.monto_efectivo || 0,
          monto_qr: (item.compras as any)?.monto_qr || 0,
        })) || [];

      // Total de Compras en Efectivo
      const totalComprasEfectivo = comprasConNombre.reduce(
        (acc, item) => acc + (Number(item.monto_efectivo) || 0),
        0
      );

      const totalVentas = itemsConNombre.reduce(
        (acc, item) => acc + item.cantidad * item.precio_unitario,
        0
      );
      const totalCompras = comprasConNombre.reduce(
        (acc, item) => acc + item.totalItem,
        0
      );

      // --- CÁLCULO DE TOTALES POR MÉTODO DE PAGO ---
      const ventasUnicasMap = new Map();
      itemsData?.forEach((item: any) => {
        if (item.ventas && item.ventas.id) {
          ventasUnicasMap.set(item.ventas.id, {
            monto_efectivo: Number(item.ventas.monto_efectivo) || 0,
            monto_qr: Number(item.ventas.monto_qr) || 0,
          });
        }
      });

      let totalVentasEfectivo = 0;
      let totalVentasQR = 0;
      ventasUnicasMap.forEach((v) => {
        totalVentasEfectivo += v.monto_efectivo;
        totalVentasQR += v.monto_qr;
      });

      let totalPagosEfectivo = 0;
      let totalPagosQR = 0;
      pagosCreditosData?.forEach((p: any) => {
        totalPagosEfectivo += Number(p.monto_efectivo) || 0;
        totalPagosQR += Number(p.monto_qr) || 0;
      });

      const totalEfectivoGeneral = totalVentasEfectivo + totalPagosEfectivo;
      const totalQRGeneral = totalVentasQR + totalPagosQR;

      // Cálculo de Efectivo Real en Caja (Apertura + Ingresos en Efectivo - Compras en Efectivo)
      const efectivoRealEnCaja = (cajaData.monto_apertura || 0) + totalEfectivoGeneral - totalComprasEfectivo;

      // Guardar de forma automática o actualizar los totales en la base de datos si es necesario
      await supabase
        .from("caja")
        .update({
          total_efectivo: efectivoRealEnCaja,
          total_qr: totalQRGeneral,
        })
        .eq("id", cajaData.id);

      const categorias: any = {};
      itemsConNombre.forEach((item) => {
        categorias[item.categoria] =
          (categorias[item.categoria] || 0) +
          item.cantidad * item.precio_unitario;
      });
      pagosDetallados.forEach((pago) => {
        categorias[pago.categoria] =
          (categorias[pago.categoria] || 0) + pago.monto;
      });

      setCaja({
        ...cajaData,
        totalVentas,
        totalCompras,
        totalPagosCreditos,
        totalVentasEfectivo: totalEfectivoGeneral,
        totalVentasQR: totalQRGeneral,
        efectivoReal: efectivoRealEnCaja,
        nombreResponsable: nombreResponsable,
      });

      setItems(itemsConNombre);
      setCompras(comprasConNombre);
      setPagosCreditos(pagosDetallados);
      setTotalesPorCategoria(
        Object.entries(categorias).map(([nombre, total]) => ({
          nombre,
          total,
        }))
      );
    } else {
      setCaja(null);
    }
    setLoading(false);
  };

  const abrirCaja = async (e: React.FormEvent) => {
    e.preventDefault();
    const monto = parseFloat(montoAperturaInput);
    if (isNaN(monto) || monto < 0) {
      return alert("Por favor, ingrese un monto de apertura válido.");
    }

    setCargandoAccion(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Enviamos solo el monto de apertura y inicializamos total_efectivo con ese mismo monto
    const { error } = await supabase.from("caja").insert([
      {
        responsable_id: user?.id,
        estado: "abierta",
        monto_apertura: monto,
        total_efectivo: monto,
        total_qr: 0,
      },
    ]);

    if (error) alert("Error: " + error.message);
    else {
      alert("Caja abierta exitosamente");
      setMontoAperturaInput("");
      cargarDatos();
    }
    setCargandoAccion(false);
  };

  if (loading) return <div className="p-12 text-center">Cargando...</div>;
  
  if (!caja)
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
        <form onSubmit={abrirCaja} className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full space-y-6">
          <h2 className="text-2xl font-black text-center text-gray-800">Apertura de Caja</h2>
          <div>
            <label className="block text-sm font-bold text-gray-600 mb-2">Monto Inicial (Bs)</label>
            <input
              type="number"
              step="0.01"
              value={montoAperturaInput}
              onChange={(e) => setMontoAperturaInput(e.target.value)}
              placeholder="0.00"
              className="w-full p-4 border border-gray-200 rounded-2xl font-black text-xl text-indigo-900 focus:outline-none focus:border-indigo-600"
              required
            />
          </div>
          <button
            type="submit"
            disabled={cargandoAccion}
            className="w-full bg-indigo-900 text-white p-4 rounded-2xl font-bold hover:bg-indigo-800 transition-all shadow-lg"
          >
            {cargandoAccion ? "Abriendo..." : "Abrir Caja"}
          </button>
        </form>
      </div>
    );

  const efectivoCajaActual = caja.efectivoReal ?? caja.monto_apertura;

  return (
    <div className="p-8 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-8">
        <header className="mb-8 flex justify-between items-center">
          <a
            href="/dashboard"
            className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100 hover:bg-gray-50"
          >
            ← Volver
          </a>
          <h1 className="text-3xl font-black">Control de Caja</h1>
          <div></div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {/* Monto Inicial */}
          <div className="bg-blue-600 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-blue-100 text-sm font-medium">Monto Inicial</p>
            <p className="text-2xl font-black mt-1">
              Bs{caja.monto_apertura.toFixed(2)}
            </p>
          </div>

          {/* Ventas Totales */}
          <div className="bg-emerald-500 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-emerald-100 text-sm font-medium">Ventas Totales</p>
            <p className="text-2xl font-black mt-1">
              Bs{caja.totalVentas.toFixed(2)}
            </p>
          </div>

          {/* Compras Totales */}
          <div className="bg-rose-500 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-rose-100 text-sm font-medium">Compras Totales</p>
            <p className="text-2xl font-black mt-1">
              Bs{caja.totalCompras.toFixed(2)}
            </p>
          </div>

          {/* Cobros de Créditos */}
          <div className="bg-amber-500 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-amber-100 text-sm font-medium">Cobros Créditos</p>
            <p className="text-2xl font-black mt-1">
              Bs{(caja.totalPagosCreditos || 0).toFixed(2)}
            </p>
          </div>

          {/* Total en Caja General */}
          <div className="bg-indigo-900 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-indigo-200 text-sm font-medium">Total en Caja</p>
            <p className="text-2xl font-black mt-1">
              Bs{(caja.monto_apertura + (caja.totalPagosCreditos || 0) + caja.totalVentas - caja.totalCompras).toFixed(2)}
            </p>
          </div>

          {/* Total QR (Enviado a BD) */}
          <div className="bg-teal-600 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-teal-100 text-sm font-medium">Total QR</p>
            <p className="text-2xl font-black mt-1">
              Bs{(caja.totalVentasQR || 0).toFixed(2)}
            </p>
          </div>
           {/* Total QR (Enviado a BD) */}
          <div className="bg-teal-600 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-teal-100 text-sm font-medium">Total ventas.EF</p>
            <p className="text-2xl font-black mt-1">
              Bs{(caja.totalVentasEfectivo || 0).toFixed(2)}
            </p>
          </div>

          {/* Total Efectivo Real (Enviado a BD) */}
          <div className="bg-cyan-600 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-cyan-100 text-sm font-medium">Total Efectivo</p>
            <p className="text-2xl font-black mt-1">
              Bs{efectivoCajaActual.toFixed(2)}
            </p>
          </div>
          
        </div>

        {/* Desglose por Categoría */}
        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
          <h3 className="text-sm font-black text-gray-800 mb-6 uppercase tracking-wider">
            Desglose por Categoría
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {totalesPorCategoria.map((cat: any) => (
              <div
                key={cat.nombre}
                className="border border-gray-100 p-4 rounded-2xl hover:border-blue-200 transition-colors"
              >
                <p className="text-[10px] text-gray-400 font-bold uppercase">
                  {cat.nombre}
                </p>
                <p className="text-xl font-black text-gray-800">
                  Bs{cat.total.toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Detalles de Ventas, Compras y Créditos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-sm font-black text-gray-800 mb-6 uppercase tracking-wider">
              Detalle de Ventas
            </h3>
            <div className="space-y-4">
              {items.map((item, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-xl transition-colors"
                >
                  <span className="font-semibold text-gray-700">
                    {item.nombreProducto}
                  </span>
                  <span className="font-black text-gray-900">
                    Bs{(item.cantidad * item.precio_unitario).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-sm font-black text-gray-800 mb-6 uppercase tracking-wider">
              Detalle de Compras
            </h3>
            <div className="space-y-4">
              {compras.map((item, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-xl transition-colors"
                >
                  <span className="font-semibold text-gray-700">
                    {item.nombreProducto}
                  </span>
                  <span className="font-black text-red-600">
                    -Bs{(item.cantidad * item.costo_unitario).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-1">
        <div className="sticky top-8 space-y-4">
          <CierreCaja 
  cajaId={caja.id} 
  totalEsperado={caja.monto_apertura + (caja.totalPagosCreditos || 0) + caja.totalVentas - caja.totalCompras}
  onCierreExitoso={cargarDatos} 
/>
          <button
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
              pagosCreditos: pagosCreditos,
            }}
            montosIniciales={[
      { label: "Monto Inicial", valor: caja.monto_apertura || 0 }
    ]}
          />
        </div>
      </div>
    </div>
  );
}