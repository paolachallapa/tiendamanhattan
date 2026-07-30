import { forwardRef } from 'react';

const ContenidoImpresion = forwardRef(({ ventas, total }: any, ref: any) => {
  // 1. Calcular los totales de efectivo y QR a partir de las ventas filtradas
  const totalEfectivo = ventas.reduce((acc: number, v: any) => acc + (v.monto_efectivo || 0), 0);
  const totalQR = ventas.reduce((acc: number, v: any) => acc + (v.monto_qr || 0), 0);

  // 2. Calcular la cantidad de productos vendidos por categoría
  const productosPorCategoria: Record<string, number> = {
    bebidas: 0,
    snacks: 0,
    helados: 0,
    otros: 0
  };

  ventas.forEach((v: any) => {
    v.detalle_ventas?.forEach((dv: any) => {
      const cat = (dv.productos?.categoria?.toLowerCase() || 'otros');
      const key = productosPorCategoria.hasOwnProperty(cat) ? cat : 'otros';
      productosPorCategoria[key] += dv.cantidad || 0;
    });
  });

  return (
    <div ref={ref} className="p-10 text-slate-900">
    <h1 className="text-3xl font-black mb-6 text-center">Reporte de Ventas</h1>
      {/* Resumen de Productos por Categoría */}
      <div className="mb-8 p-4 bg-slate-50 rounded-2xl border border-slate-200">
        <h2 className="text-lg font-bold mb-3">Productos Vendidos por Categoría</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-slate-500 block">Bebidas</span>
            <span className="font-black text-base">{productosPorCategoria.bebidas} un.</span>
          </div>
          <div>
            <span className="text-slate-500 block">Snacks</span>
            <span className="font-black text-base">{productosPorCategoria.snacks} un.</span>
          </div>
          <div>
            <span className="text-slate-500 block">Helados</span>
            <span className="font-black text-base">{productosPorCategoria.helados} un.</span>
          </div>
          <div>
            <span className="text-slate-500 block">Otros</span>
            <span className="font-black text-base">{productosPorCategoria.otros} un.</span>
          </div>
        </div>
      </div>
      {/* Totales Generales en Cuadritos (En una sola línea) */}
      <div className="grid grid-cols-3 gap-4 pt-2">
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-right">
          <span className="text-xs font-bold text-slate-500 uppercase block">Total Efectivo</span>
          <span className="text-xl font-black text-slate-900">Bs. {totalEfectivo.toFixed(2)}</span>
        </div>
        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-right">
          <span className="text-xs font-bold text-slate-500 uppercase block">Total QR</span>
          <span className="text-xl font-black text-slate-900">Bs. {totalQR.toFixed(2)}</span>
        </div>
        <div className="p-4 bg-slate-900 text-white rounded-2xl text-right shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase block">Total General</span>
          <span className="text-2xl font-black">Bs. {total.toFixed(2)}</span>
        </div>
      </div>
      <br />
      {/* Tabla de ventas detalladas */}
      <table className="w-full border-collapse mb-8 text-sm">
        <thead>
          <tr className="border-b-2 border-slate-900 text-left">
            <th className="py-2">Fecha</th>
            <th className="py-2">Usuario</th>
            <th className="py-2 text-right">Efectivo</th>
            <th className="py-2 text-right">QR</th>
            <th className="py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {ventas.map((v: any) => (
            <tr key={v.id} className="border-b border-slate-200">
              <td className="py-2">{new Date(v.fecha).toLocaleString()}</td>
              <td className="py-2">{v.usuarios?.nombre}</td>
              <td className="py-2 text-right">${(v.monto_efectivo || 0).toFixed(2)}</td>
              <td className="py-2 text-right">${(v.monto_qr || 0).toFixed(2)}</td>
              <td className="py-2 text-right font-bold">${v.total.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});

ContenidoImpresion.displayName = 'ContenidoImpresion';
export default ContenidoImpresion;