"use client";

export default function ReporteImpresion({
  ref,
  caja,
  items,
  montosIniciales,
}: any) {
  // Aseguramos que items tenga estructuras por defecto si no están presentes
  const ventas = items.ventas || [];
  const compras = items.compras || [];
  const pagosCreditos = items.pagosCreditos || [];

  const totalVentasEfectivo =
    ventas.reduce((sum: number, v: any) => sum + (v.monto_efectivo || 0), 0) ||
    0;
  const totalVentasQR =
    ventas.reduce((sum: number, v: any) => sum + (v.monto_qr || 0), 0) || 0;

  const totalComprasEfectivo =
    compras.reduce((sum: number, c: any) => sum + (c.monto_efectivo || 0), 0) ||
    0;
  const totalComprasQR =
    compras.reduce((sum: number, c: any) => sum + (c.monto_qr || 0), 0) || 0;

  // Cálculos de Pagos de Créditos
  const totalPagosCreditosEfectivo = pagosCreditos.reduce((sum: number, p: any) => sum + (Number(p.monto_efectivo) || 0), 0);
  const totalPagosCreditosQR = pagosCreditos.reduce((sum: number, p: any) => sum + (Number(p.monto_qr) || 0), 0);

  // Totales Reales para el Cierre
  const efectivoRealEnCaja = 
    caja.monto_apertura + 
    totalVentasEfectivo - 
    totalComprasEfectivo + 
    totalPagosCreditosEfectivo;

  const qrRealTotal = 
    totalVentasQR - 
    totalComprasQR + 
    totalPagosCreditosQR;

  const totalCaja =
    caja.monto_apertura +
    caja.totalVentas -
    caja.totalCompras +
    (caja.totalPagosCreditos || 0);

 // --- CONSOLIDAR DESGLOSE POR CATEGORÍA EN EL REPORTE ---
  const categoriasMap: { [key: string]: { efectivo: number; qr: number; inicial: number; compras: number } } = {
    Bebidas: { efectivo: caja?.inicial_bebidas || 0, qr: 0, inicial: caja?.inicial_bebidas || 0, compras: 0 },
    Snacks: { efectivo: caja?.inicial_snacks || 0, qr: 0, inicial: caja?.inicial_snacks || 0, compras: 0 },
    Helados: { efectivo: caja?.inicial_helados || 0, qr: 0, inicial: caja?.inicial_helados || 0, compras: 0 },
    Vitrina: { efectivo: caja?.inicial_otros || 0, qr: 0, inicial: caja?.inicial_otros || 0, compras: 0 },
  };

  const normalizarCategoria = (cat: string) => {
    if (!cat) return "Vitrina";
    const catLower = cat.trim().toLowerCase();
    
    if (catLower === "otros" || catLower === "vitrina") return "Vitrina";

    const encontrada = Object.keys(categoriasMap).find(
      (k) => k.toLowerCase() === catLower
    );
    return encontrada || "Vitrina";
  };
  // ... (código previo igual)

  // Procesar ventas en el mapa por categoría
  ventas.forEach((item: any) => {
    const catRaw = item.categoria || "Otros";
    const cat = normalizarCategoria(catRaw);
    
    // VALIDACIÓN DE SEGURIDAD
    if (!categoriasMap[cat]) {
      categoriasMap[cat] = { efectivo: 0, qr: 0, inicial: 0, compras: 0 };
    }
    
    categoriasMap[cat].efectivo += Number(item.monto_efectivo) || 0;
    categoriasMap[cat].qr += Number(item.monto_qr) || 0;
  });

  // Procesar pagos de créditos en el mapa por categoría
  pagosCreditos.forEach((item: any) => {
    const catRaw = item.categoria || "Otros";
    const cat = normalizarCategoria(catRaw);
    
    // VALIDACIÓN DE SEGURIDAD
    if (!categoriasMap[cat]) {
      categoriasMap[cat] = { efectivo: 0, qr: 0, inicial: 0, compras: 0 };
    }
    
    categoriasMap[cat].efectivo += Number(item.monto_efectivo) || 0;
    categoriasMap[cat].qr += Number(item.monto_qr) || 0;
  });

  // Restar compras en el mapa por categoría
  compras.forEach((item: any) => {
    const catRaw = item.categoria || "Otros";
    const cat = normalizarCategoria(catRaw);
    
    // VALIDACIÓN DE SEGURIDAD
    if (!categoriasMap[cat]) {
      categoriasMap[cat] = { efectivo: 0, qr: 0, inicial: 0, compras: 0 };
    }

    const costoTotal = (item.cantidad || 0) * (item.costo_unitario || 0);
    const efecCompra = (item.monto_efectivo > 0) ? Number(item.monto_efectivo) : costoTotal;
    categoriasMap[cat].efectivo -= efecCompra;
  });

  // ... (resto del código)

  const totalesPorCategoria = Object.entries(categoriasMap).map(([nombre, val]) => ({
    nombre,
    efectivo: val.efectivo,
    qr: val.qr,
    total: val.efectivo + val.qr,
  }));

  return (
    <div className="hidden">
      <div ref={ref} className="p-10 font-sans text-gray-900">
        <div className="mb-6 border-b-2 border-black pb-2">
          <h1 className="text-2xl font-black text-center">Reporte de Caja</h1>
          <p className="text-sm text-gray-600">
            Responsable:{" "}
            <span className="font-bold">{caja.nombreResponsable}</span> | Fecha:{" "}
            {new Date().toLocaleString()}
          </p>
        </div>
        
        {/* Resumen General ajustado a 3 columnas para incluir Efectivo y QR intermedios */}
        <div className="grid grid-cols-3 gap-6 mb-8 items-center">
          <div>
            <h2 className="font-bold mb-2 text-xs uppercase text-gray-500">
              Monto Inicial
            </h2>
            <p className="font-bold text-lg">Bs{caja.monto_apertura.toFixed(2)}</p>
          </div>
          <div className="border-x px-4 border-gray-200">
            <h2 className="font-bold mb-1 text-xs uppercase text-gray-500">
              Desglose Cierre
            </h2>
            <p className="text-sm font-semibold">
              Efectivo: Bs{efectivoRealEnCaja.toFixed(2)}
            </p>
            <p className="text-sm font-semibold">
              QR: Bs{qrRealTotal.toFixed(2)}
            </p>
          </div>
          <div>
            <h2 className="font-bold mb-2 text-xs uppercase text-gray-500">
              Total en Caja (Cierre)
            </h2>
            <p className="text-2xl font-black text-indigo-900">
              Bs{totalCaja.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="font-bold border-b mb-4">Montos Iniciales</h2>
          <div className="grid grid-cols-4 gap-4">
            {montosIniciales.map((m: any) => (
              <div key={m.label}>
                <p className="text-xs uppercase">{m.label}</p>
                <p className="font-bold">Bs{m.valor.toFixed(2)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* --- SECCIÓN NUEVA: Totales por Categoría (Efectivo y QR) --- */}
        <div className="mb-8 border-t pt-4">
          <h2 className="font-bold mb-4 text-xs uppercase text-gray-700">
            Desglose por Categoría (Efectivo / QR)
          </h2>
          <div className="grid grid-cols-4 gap-4">
            {totalesPorCategoria.map((cat: any) => (
              <div key={cat.nombre} className="border border-gray-200 p-3 rounded-lg bg-gray-50">
                <p className="text-xs font-black uppercase text-indigo-700 mb-1">
                  {cat.nombre}
                </p>
                <div className="flex justify-between text-xs mb-0.5">
                  <span className="text-gray-500">Efectivo:</span>
                  <span className="font-bold">Bs{cat.efectivo.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-500">QR:</span>
                  <span className="font-bold">Bs{cat.qr.toFixed(2)}</span>
                </div>
                <div className="border-t pt-1 flex justify-between text-xs font-black">
                  <span>Total:</span>
                  <span className="text-indigo-900">Bs{cat.total.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Desglose de Operaciones */}
        <div className="grid grid-cols-3 gap-8 mb-8 border-t pt-4">
          <div>
            <h2 className="font-bold mb-1">Resumen Ventas</h2>
            <p>Efectivo: Bs{totalVentasEfectivo.toFixed(2)}</p>
            <p>QR: Bs{totalVentasQR.toFixed(2)}</p>
            <p className="font-bold mt-1">
              Total: Bs{caja.totalVentas.toFixed(2)}
            </p>
          </div>
          <div>
            <h2 className="font-bold mb-1 text-red-600">Resumen Compras</h2>
            <p>Efectivo: Bs{totalComprasEfectivo.toFixed(2)}</p>
            <p>QR: Bs{totalComprasQR.toFixed(2)}</p>
            <p className="font-bold mt-1 text-red-600">
              Total: -Bs{caja.totalCompras.toFixed(2)}
            </p>
          </div>
          <div>
            <h2 className="font-bold mb-2 text-amber-600">Resumen Cobros Créditos</h2>
            <p>Efectivo: Bs{totalPagosCreditosEfectivo.toFixed(2)}</p>
            <p>QR: Bs{totalPagosCreditosQR.toFixed(2)}</p>
            <p className="font-bold">Total: Bs{(caja.totalPagosCreditos || 0).toFixed(2)}</p>
          </div>
        </div>

        {/* Detalle de Movimientos */}
        <div className="mb-8 border-t pt-4">
          <h2 className="font-bold mb-4">Detalle de Movimientos</h2>

          <div className="mb-4">
            <h3 className="text-xs font-bold uppercase text-emerald-600 mb-2">
              Ventas
            </h3>
            {ventas.length > 0 ? (
              ventas.map((item: any, i: number) => (
                <div
                  key={`v-${i}`}
                  className="flex justify-between py-1 border-b text-sm"
                >
                  <span>{item.nombreProducto}</span>
                  <span className="font-bold">
                    Bs{(item.cantidad * item.precio_unitario).toFixed(2)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm italic text-gray-400">
                Sin ventas registradas.
              </p>
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase text-red-600 mb-2">
              Compras
            </h3>
            {compras.length > 0 ? (
              compras.map((item: any, i: number) => (
                <div
                  key={`c-${i}`}
                  className="flex justify-between py-1 border-b text-sm"
                >
                  <span>{item.nombreProducto}</span>
                  <span className="text-red-600 font-bold">
                    -Bs{(item.cantidad * item.costo_unitario).toFixed(2)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm italic text-gray-400">
                Sin compras registradas.
              </p>
            )}
          </div>
          <div className="mt-4">
                <h3 className="text-xs font-bold uppercase text-amber-600 mb-2">Cobros de Créditos</h3>
                {pagosCreditos.length > 0 ? pagosCreditos.map((item: any, i: number) => (
                    <div key={`p-${i}`} className="flex justify-between py-1 border-b text-sm">
                        <span>{item.nombreProducto}</span>
                        <span className="font-bold">Bs{item.monto.toFixed(2)}</span>
                    </div>
                )) : <p className="text-sm italic text-gray-400">Sin cobros de créditos registrados.</p>}
            </div>
        </div>

        <div className="border-t-2 border-black pt-4 text-right">
          <div className="h-16"></div>
          <p className="text-sm">Firma responsable:</p>
          <div className="h-16"></div>
          <p className="border-t border-black inline-block w-48 text-center pt-1">
            Nombre y Sello
          </p>
        </div>
      </div>
    </div>
  );
}