"use client";
import { useEffect, useState, useRef } from "react";
import { supabase } from "../../lib/supabase";
import { useReactToPrint } from "react-to-print";
import CierreCaja from "./CierreCaja";
import FormularioApertura from "./FormularioApertura";
import ReporteImpresion from "./ReporteImpresion";

export default function ControlCajaPage() {
  const [caja, setCaja] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [compras, setCompras] = useState<any[]>([]);
  const [pagosCreditos, setPagosCreditos] = useState<any[]>([]);
  const [totalesPorCategoria, setTotalesPorCategoria] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cargandoAccion, setCargandoAccion] = useState(false);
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

      // 1. Ventas con sus montos de efectivo y qr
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

      // 2. Pagos de créditos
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

      const totalPagosCreditos =
        pagosCreditosData?.reduce(
          (acc, p) => acc + (Number(p.total) || 0),
          0
        ) || 0;

      // 3. Compras
      const { data: comprasData } = await supabase
        .from("detalle_compras")
        .select(
          `
    cantidad, 
    costo_unitario, 
    compras!inner ( caja_id, monto_efectivo, monto_qr ), 
    productos ( nombre, categoria )
  `
        )
        .eq("compras.caja_id", cajaData.id);

      const comprasConNombre =
        comprasData?.map((item) => ({
          ...item,
          nombreProducto: (item.productos as any)?.nombre || "Compra externa",
          categoria: (item.productos as any)?.categoria || "Otros",
          totalItem: item.cantidad * item.costo_unitario,
          monto_efectivo: (item.compras as any)?.monto_efectivo || 0,
          monto_qr: (item.compras as any)?.monto_qr || 0,
        })) || [];

      const totalVentas = itemsConNombre.reduce(
        (acc, item) => acc + item.cantidad * item.precio_unitario,
        0
      );
      const totalCompras = comprasConNombre.reduce(
        (acc, item) => acc + item.totalItem,
        0
      );

      // --- CÁLCULO DE TOTALES GENERALES POR MÉTODO DE PAGO ---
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

      // Cálculo de Efectivo Real en Caja
      const efectivoRealEnCaja = (cajaData.monto_apertura || 0) + totalEfectivoGeneral - totalCompras;

      // --- ENVIAR LOS DATOS ACTUALIZADOS DE EFECTIVO Y QR A SUPABASE ---
      await supabase
        .from("caja")
        .update({
          total_efectivo: efectivoRealEnCaja,
          total_qr: totalQRGeneral,
        })
        .eq("id", cajaData.id);

      // --- CONSOLIDAR DESGLOSE POR CATEGORÍA CON EFECTIVO Y QR ---
     // --- CONSOLIDAR DESGLOSE POR CATEGORÍA CON EFECTIVO Y QR ---
      const categoriasMap: { [key: string]: { efectivo: number; qr: number; inicial: number; compras: number } } = {
        Bebidas: { efectivo: cajaData.inicial_bebidas || 0, qr: 0, inicial: cajaData.inicial_bebidas || 0, compras: 0 },
        Snacks: { efectivo: cajaData.inicial_snacks || 0, qr: 0, inicial: cajaData.inicial_snacks || 0, compras: 0 },
        Helados: { efectivo: cajaData.inicial_helados || 0, qr: 0, inicial: cajaData.inicial_helados || 0, compras: 0 },
        Vitrina: { efectivo: cajaData.inicial_otros || 0, qr: 0, inicial: cajaData.inicial_otros || 0, compras: 0 },
      };

      const normalizarCategoria = (cat: string) => {
        if (!cat) return "Vitrina"; // Si viene vacía, la mandamos a Vitrina (o la que prefieras por defecto)
        const catLower = cat.trim().toLowerCase();
        
        // Mapeo manual para asegurar que "otros" apunte a "Vitrina"
        if (catLower === "otros" || catLower === "vitrina") return "Vitrina";

        const encontrada = Object.keys(categoriasMap).find(
          (k) => k.toLowerCase() === catLower
        );
        return encontrada || "Vitrina"; // Si no la encuentra, la agrupa en Vitrina en vez de fallar
      };

      itemsData?.forEach((item: any) => {
        const catRaw = item.productos?.categoria || "Vitrina";
        const cat = normalizarCategoria(catRaw);
        
        // Seguridad por si la categoría aún no existe en el mapa
        if (!categoriasMap[cat]) {
          categoriasMap[cat] = { efectivo: 0, qr: 0, inicial: 0, compras: 0 };
        }
        
        const subtotal = (item.cantidad || 0) * (item.precio_unitario || 0);
        const ventaPadre = item.ventas;
        const totalVentaPadre = itemsData
          .filter((i: any) => i.ventas?.id === ventaPadre?.id)
          .reduce((acc, i) => acc + i.cantidad * i.precio_unitario, 0);

        if (totalVentaPadre > 0) {
          const proporcion = subtotal / totalVentaPadre;
          categoriasMap[cat].efectivo += (Number(ventaPadre?.monto_efectivo) || 0) * proporcion;
          categoriasMap[cat].qr += (Number(ventaPadre?.monto_qr) || 0) * proporcion;
        }
      });

      pagosCreditosData?.forEach((p: any) => {
        const detalles = (p.creditos as any)?.detalle_creditos || [];
        const totalPago = Number(p.total) || 1;
        detalles.forEach((d: any) => {
          const catRaw = d.productos?.categoria || "Otros";
          const cat = normalizarCategoria(catRaw);
          
          const subtotalItem = (d.cantidad || 0) * (d.precio_unitario || 0);
          const proporcion = subtotalItem / totalPago;
          categoriasMap[cat].efectivo += (Number(p.monto_efectivo) || 0) * proporcion;
          categoriasMap[cat].qr += (Number(p.monto_qr) || 0) * proporcion;
        });
      });

      comprasData?.forEach((c: any) => {
        const catRaw = c.productos?.categoria || "Otros";
        const cat = normalizarCategoria(catRaw);
        
        const costoTotal = (c.cantidad || 0) * (c.costo_unitario || 0);
        categoriasMap[cat].efectivo -= costoTotal; 
        categoriasMap[cat].compras += costoTotal;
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
        Object.entries(categoriasMap).map(([nombre, val]) => ({
          nombre,
          efectivo: val.efectivo,
          qr: val.qr,
          total: val.efectivo + val.qr,
        }))
      );
    } else {
      setCaja(null);
    }
    setLoading(false);
  };

  const abrirCaja = async (iniciales: any) => {
    setCargandoAccion(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const totalApertura = Object.values(iniciales).reduce(
      (acc: number, val: any) => acc + (parseFloat(val) || 0),
      0
    );

    const { error } = await supabase.from("caja").insert([
      {
        responsable_id: user?.id,
        estado: "abierta",
        monto_apertura: totalApertura,
        total_efectivo: totalApertura,
        total_qr: 0,
        inicial_bebidas: parseFloat(iniciales.bebidas) || 0,
        inicial_snacks: parseFloat(iniciales.snacks) || 0,
        inicial_helados: parseFloat(iniciales.helados) || 0,
        inicial_otros: parseFloat(iniciales.otros) || 0,
      },
    ]);

    if (error) alert("Error: " + error.message);
    else {
      alert("Caja abierta");
      cargarDatos();
    }
    setCargandoAccion(false);
  };

  if (loading) return <div className="p-12 text-center">Cargando...</div>;
  if (!caja)
    return <FormularioApertura onAbrir={abrirCaja} cargando={cargandoAccion} />;

  const montosIniciales = [
    { label: "Bebidas", valor: caja.inicial_bebidas || 0 },
    { label: "Snacks", valor: caja.inicial_snacks || 0 },
    { label: "Helados", valor: caja.inicial_helados || 0 },
    { label: "Vitrina", valor: caja.inicial_otros || 0 },
  ];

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
          <a className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100 hover:bg-gray-50"></a>
        </header>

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

        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <div className="bg-blue-600 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-blue-100 text-sm font-medium">Monto Inicial del turno</p>
            <p className="text-2xl font-black mt-1">
              Bs{caja.monto_apertura.toFixed(2)}
            </p>
          </div>

          <div className="bg-emerald-500 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-emerald-100 text-sm font-medium">
              Ventas Totales
            </p>
            <p className="text-2xl font-black mt-1">
              Bs{caja.totalVentas.toFixed(2)}
            </p>
          </div>

          <div className="bg-rose-500 p-4 rounded-3xl text-white shadow-xl">
             {/*  <p className="text-rose-100 text-sm font-medium">Compras Totales</p>*/}
            <p className="text-rose-100 text-sm font-medium">Egresos</p>
            <p className="text-2xl font-black mt-1">
              Bs{caja.totalCompras.toFixed(2)}
            </p>
          </div>

          <div className="bg-amber-500 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-amber-100 text-sm font-medium">
              Cobros Créditos
            </p>
            <p className="text-2xl font-black mt-1">
              Bs{(caja.totalPagosCreditos || 0).toFixed(2)}
            </p>
          </div>

          <div className="bg-indigo-900 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-indigo-200 text-sm font-medium">Total en Caja</p>
            <p className="text-2xl font-black mt-1">
              Bs
              {(
                caja.monto_apertura +
                (caja.totalPagosCreditos || 0) +
                caja.totalVentas -
                caja.totalCompras
              ).toFixed(2)}
            </p>
          </div>

          <div className="bg-teal-600 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-teal-100 text-sm font-medium">Total QR</p>
            <p className="text-2xl font-black mt-1">
              Bs{(caja.totalVentasQR + caja.totalPagosQR || 0).toFixed(2)}
            </p>
          </div>

          <div className="bg-cyan-600 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-cyan-100 text-sm font-medium">Total Ef. Movimientos</p>
            <p className="text-2xl font-black mt-1">
              Bs{(caja.totalVentasEfectivo - caja.totalCompras +caja.totalPagosCreditos || 0).toFixed(2)}
            </p>
          </div>

          <div className="bg-blue-600 p-4 rounded-3xl text-white shadow-xl">
            <p className="text-cyan-100 text-sm font-medium">Total Efectivo</p>
            <p className="text-2xl font-black mt-1">
              Bs{(caja.totalVentasEfectivo + caja.monto_apertura - caja.totalCompras || 0).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Desglose por Categoría con Efectivo y QR */}
        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-black text-gray-800 mb-6 uppercase tracking-wider text-sm">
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
                  <span className="font-bold text-gray-800">Bs{cat.efectivo.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-500 font-medium">QR:</span>
                  <span className="font-bold text-gray-800">Bs{cat.qr.toFixed(2)}</span>
                </div>
                <div className="border-t pt-2 flex justify-between text-base font-black">
                  <span className="text-gray-700">Total:</span>
                  <span className="text-indigo-900">Bs{cat.total.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-black text-gray-800 mb-6 uppercase tracking-wider text-sm">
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
            <h3 className="text-lg font-black text-gray-800 mb-6 uppercase tracking-wider text-sm">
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
          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-black text-gray-800 mb-6 uppercase tracking-wider text-sm">
              Detalle de Cobros de Créditos
            </h3>
            <div className="space-y-4">
              {pagosCreditos.map((item, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-xl transition-colors"
                >
                  <div>
                    <span className="font-semibold text-gray-700 block">
                      {item.nombreProducto}
                    </span>
                    <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                      {item.categoria}
                    </span>
                  </div>
                  <span className="font-black text-gray-900">
                    Bs{item.monto.toFixed(2)}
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
            totalesPorCategoria={totalesPorCategoria}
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
            montosIniciales={montosIniciales}
          />
        </div>
      </div>
    </div>
  );
}