"use client";
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useReactToPrint } from 'react-to-print';

export default function ReportesVentasPage() {
  const [ventas, setVentas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [fechaFin, setFechaFin] = useState(new Date().toISOString().split('T')[0]);
  
  const componentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: componentRef });

  useEffect(() => { cargarReportes(); }, [fechaInicio, fechaFin]);

  const cargarReportes = async () => {
    setLoading(true);
    // Ajustado para traer la categoría desde productos (campo texto)
    const { data, error } = await supabase
      .from('ventas')
      .select(`
        id, total, fecha, usuario_id, monto_efectivo, monto_qr,
        usuarios ( nombre ),
        detalle_ventas ( 
          cantidad, precio_unitario,
          productos ( categoria ) 
        )
      `)
      .gte('fecha', `${fechaInicio}T00:00:00`)
      .lte('fecha', `${fechaFin}T23:59:59`)
      .order('fecha', { ascending: false });

    if (!error) setVentas(data || []);
    setLoading(false);
  };

  const totalGeneral = ventas.reduce((acc, v) => acc + (v.total || 0), 0);
  const ticketPromedio = ventas.length > 0 ? totalGeneral / ventas.length : 0;

   // Lógica unificada: Calcula cantidad y monto por categoría
  const calcularResumen = () => {
    const resumen: Record<string, { cantidad: number, monto: number }> = {
      bebidas: { cantidad: 0, monto: 0 },
      snacks: { cantidad: 0, monto: 0 },
      helados: { cantidad: 0, monto: 0 },
      otros: { cantidad: 0, monto: 0 }
    };

    ventas.forEach(venta => {
      venta.detalle_ventas?.forEach((dv: any) => {
        const cat = (dv.productos?.categoria?.toLowerCase() || 'otros');
        const key = resumen.hasOwnProperty(cat) ? cat : 'otros';
        resumen[key].cantidad += dv.cantidad || 0;
        resumen[key].monto += (dv.cantidad * dv.precio_unitario) || 0;
      });
    });
    return resumen;
  };
const resumen = calcularResumen();
  const descargarCSV = () => {
    const cabeceras = ["ID,Fecha,Usuario,Total,Efectivo,QR"];
    const filas = ventas.map(v => `${v.id},${v.fecha},${v.monto_qr > 0 ? 'QR / Digital' : 'Efectivo'},${v.usuarios?.nombre || 'Sin asignar'},${v.total},${v.monto_efectivo || 0},${v.monto_qr || 0}`);
    const csvContent = [cabeceras, ...filas].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_ventas_${fechaInicio}_${fechaFin}.csv`;
    a.click();
  };

  return (
   <div className="p-10 md:p-12 max-w-screen-2xl mx-auto space-y-8 min-h-screen bg-slate-50">
  {/* Botón Volver estilizado */}
  <a 
    href="/dashboard" 
    className="inline-flex items-center gap-2 bg-white px-5 py-2.5 rounded-2xl font-bold text-slate-600 shadow-sm border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 transition-all active:scale-95"
  >
    <span className="text-xl">←</span> Volver al inicio
  </a>
    
  <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
    <div className="space-y-1">
      <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">Reporte de Ventas</h1>
      <p className="text-slate-400 font-medium">Analiza el rendimiento y métricas de tus ventas</p>
    </div>

    <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
      <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
        <input 
          type="date" 
          value={fechaInicio} 
          onChange={(e) => setFechaInicio(e.target.value)} 
          className="bg-transparent px-3 py-2 text-sm font-bold text-slate-700 outline-none cursor-pointer" 
        />
        <span className="text-slate-300 font-black">/</span>
        <input 
          type="date" 
          value={fechaFin} 
          onChange={(e) => setFechaFin(e.target.value)} 
          className="bg-transparent px-3 py-2 text-sm font-bold text-slate-700 outline-none cursor-pointer" 
        />
      </div>

      <div className="flex gap-2">
        <button 
          onClick={handlePrint} 
          className="bg-slate-900 text-white px-5 py-3 rounded-2xl font-bold hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-200"
        >
          Imprimir
        </button>
        <button 
          onClick={descargarCSV} 
          className="bg-emerald-600 text-white px-5 py-3 rounded-2xl font-bold hover:bg-emerald-700 transition-all active:scale-95 shadow-lg shadow-emerald-200"
        >
          Exportar CSV
        </button>
      </div>
    </div>
  </header>

    {/* Tarjetas de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-emerald-400  to-emerald-600 p-8 rounded-3xl text-white shadow-lg">
          <p className="opacity-80 font-bold uppercase">Total Vendido</p>
          <p className="text-5xl font-black mt-2">Bs.{totalGeneral.toFixed(2)}</p>
        </div>
        <div className="bg-white p-8 rounded-3xl border-b-4 border-blue-500 shadow-sm">
          <p className="text-gray-400 font-bold uppercase">Cantidad Ventas</p>
          <p className="text-5xl font-black mt-2 text-gray-800">{ventas.length}</p>
        </div>
        <div className="bg-white p-8 rounded-3xl border-b-4 border-amber-500 shadow-sm">
          <p className="text-gray-400 font-bold uppercase">Ticket Promedio</p>
          <p className="text-5xl font-black mt-2 text-gray-800">Bs.{ticketPromedio.toFixed(2)}</p>
        </div>
      </div>

   {/* Resumen Categorías - Diseño Personalizado */}
<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
  {Object.entries(resumen).map(([cat, val]) => {
    // Definición de estilos por categoría
    const config: Record<string, { bg: string, text: string, icon: string, border: string }> = {
      bebidas: { bg: 'bg-blue-50', text: 'text-blue-600', icon: '🥤', border: 'border-blue-100' },
      snacks: { bg: 'bg-amber-50', text: 'text-amber-600', icon: '🍿', border: 'border-amber-100' },
      helados: { bg: 'bg-pink-50', text: 'text-pink-600', icon: '🍦', border: 'border-pink-100' },
      otros: { bg: 'bg-slate-50', text: 'text-slate-600', icon: '📦', border: 'border-slate-100' }
    };

    const style = config[cat] || config['otros'];

    return (
      <div 
        key={cat} 
        className={`group relative bg-white p-6 rounded-3xl border ${style.border} shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden`}
      >
        <div className="flex justify-between items-start mb-4">
          <p className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">{cat}</p>
          <span className="text-xl">{style.icon}</span>
        </div>
        
        <div className="flex flex-col">
          <span className="text-4xl font-black text-slate-900">{val.cantidad}</span>
          <span className={`text-sm font-bold ${style.text} ${style.bg} px-3 py-1 rounded-full w-fit mt-2`}>
            Bs. {val.monto.toFixed(2)}
          </span>
        </div>
        
        {/* Barra de color inferior fija */}
        <div className={`absolute bottom-0 left-0 w-full h-1.5 ${style.text.replace('text', 'bg').replace('-600', '-400')}`} />
      </div>
    );
  })}
</div>

      {/* Tabla Principal */}
      <div className="bg-white p-10 rounded-3xl shadow-sm border border-gray-100">
        <table className="w-full">
          <thead>
            <tr className="text-left text-gray-400 text-sm font-bold uppercase border-b border-gray-100">
              
              <th className="pb-6">Usuario</th>
              <th className="pb-6">Fecha y Hora</th>
              <th className="pb-6">Metodo</th>
              <th className="pb-6 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {ventas.map((venta) => (
              <tr key={venta.id} className="hover:bg-gray-50 transition-colors">
                
                <td className="py-6 font-semibold text-gray-900">{venta.usuarios?.nombre || 'Sin asignar'}</td>
                <td className="py-6 text-gray-600">{new Date(venta.fecha).toLocaleString()}</td>
                <td className="py-6 text-gray-600">{venta.monto_qr > 0 ? 'QR / Digital' : 'Efectivo'}</td>
                <td className="py-6 text-right text-lg font-black text-gray-900">${venta.total.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Contenido Oculto Actualizado para Impresión */}
      <div className="hidden">
        <div ref={componentRef} className="p-10">
          <h1 className="text-3xl font-black mb-6">Reporte de Ventas: {fechaInicio} al {fechaFin}</h1>
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2">Fecha</th>
                <th className="text-left py-2">Usuario</th>
                <th className="text-left py-2">Tipopago</th>
                <th className="text-right py-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {ventas.map(v => (
                <tr key={v.id} className="border-b">
                  <td className="py-2">{new Date(v.fecha).toLocaleString()}</td>
                  <td className="py-2">{v.usuarios?.nombre || 'Sin asignar'}</td>
                  <td className="py-2">{v.monto_qr > 0 ? 'QR / Digital' : 'Efectivo'}</td>
                  <td className="text-right py-2">${v.total.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-2xl font-black mt-6">TOTAL GENERAL: Bs.{totalGeneral.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
}