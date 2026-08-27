"use client";

import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { ArrowLeft, X, Trash2 } from "lucide-react";

export default function HistorialVentas() {
  const [ventas, setVentas] = useState<any[]>([]);
  const [ventaSeleccionada, setVentaSeleccionada] = useState<any>(null);
  const [detalles, setDetalles] = useState<any[]>([]);
  const [esAdmin, setEsAdmin] = useState(false);

  useEffect(() => {
    fetchVentas();
    verificarRolAdmin();
  }, []);

  const verificarRolAdmin = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Consulta la tabla 'usuarios' buscando el campo 'rol' para el usuario autenticado
    const { data: userData, error } = await supabase
      .from('usuarios')
      .select('rol')
      .eq('id', user.id)
      .single();

    if (!error && userData) {
      if (userData.rol === 'admin') {
        setEsAdmin(true);
      }
    }
  };

  const fetchVentas = async () => {
    const { data, error } = await supabase
      .from('ventas')
      .select('id, fecha, total, monto_efectivo, monto_qr, usuario_id, usuarios ( nombre )')
      .order('fecha', { ascending: false });
    
    if (error) {
      console.error("Error al cargar ventas:", error);
    } else { 
      setVentas(data || []);
    }
  };

  const abrirDetalle = async (venta: any) => {
    setVentaSeleccionada(venta);
    const { data } = await supabase
      .from('detalle_ventas')
      .select(`
        cantidad,
        precio_unitario,
        productos ( nombre )
      `)
      .eq('venta_id', venta.id);
    
    setDetalles(data || []);
  };

  const eliminarVenta = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();

    if (!confirm("¿Estás seguro de que deseas eliminar esta venta? Esta acción no se puede deshacer.")) {
      return;
    }

    const { error } = await supabase
      .from('ventas')
      .delete()
      .eq('id', id);

    if (error) {
      console.error("Error al eliminar la venta:", error);
      alert("Hubo un error al eliminar la venta: " + error.message);
    } else {
      setVentas(ventas.filter(v => v.id !== id));
    }
  };

  return (
    <div className="p-6 md:p-12 max-w-5xl mx-auto">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-black text-gray-900">Historial de Ventas</h1>
        <a href="/ventas" className="flex items-center gap-2 bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100 hover:bg-gray-50">
          <ArrowLeft size={18} /> Volver
        </a>
      </header>

      <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
        <table className="w-full text-left">
          <thead className="bg-gray-50 uppercase text-[10px] font-black text-gray-400">
            <tr>
              <th className="p-6">Fecha</th>
              <th className="p-6">encargado</th>
              <th className="p-6">ID</th>
              <th className="p-6">Efectivo</th>
              <th className="p-6">QR</th>
              <th className="p-6 text-right">Total</th>
              {esAdmin && <th className="p-6 text-center">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {ventas.map(v => (
              <tr 
                key={v.id} 
                onClick={() => abrirDetalle(v)} 
                className="hover:bg-indigo-50 cursor-pointer transition"
              >
                <td className="p-6 font-medium text-gray-600 text-sm">
                  {new Date(v.fecha).toLocaleDateString()} <br/> 
                  <span className="text-xs text-gray-400">{new Date(v.fecha).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </td>
                <td className="py-6 font-semibold">{v.usuarios?.nombre || 'N/A'}</td>
                <td className="p-6 font-mono text-xs text-gray-400">{v.id}</td>
                <td className="p-6 font-bold text-gray-600">Bs{Number(v.monto_efectivo || 0).toFixed(2)}</td>
                <td className="p-6 font-bold text-indigo-600">Bs{Number(v.monto_qr || 0).toFixed(2)}</td>
                <td className="p-6 font-black text-emerald-600 text-right text-lg">Bs{Number(v.total).toFixed(2)}</td>
                
                {esAdmin && (
                  <td className="p-6 text-center">
                    <button 
                      onClick={(e) => eliminarVenta(e, v.id)}
                      className="p-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all shadow-sm"
                      title="Eliminar venta"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal de Detalle */}
      {ventaSeleccionada && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white p-8 rounded-3xl w-full max-w-sm shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-black text-xl">Detalle Venta #{ventaSeleccionada.id}</h2>
              <button onClick={() => setVentaSeleccionada(null)}><X size={24}/></button>
            </div>
            
            <div className="space-y-3">
              {detalles.map((d, i) => (
                <div key={i} className="flex justify-between py-2 border-b border-gray-100">
                  <span className="font-bold text-gray-700">{d.productos?.nombre} <span className="text-gray-400 font-normal">x{d.cantidad}</span></span>
                  <span className="font-black text-indigo-600">Bs{Number(d.precio_unitario).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t-2 border-gray-100 text-right">
              <p className="text-gray-400 text-xs font-black uppercase">Total Pagado</p>
              <p className="text-3xl font-black text-emerald-600">Bs{Number(ventaSeleccionada.total).toFixed(2)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}