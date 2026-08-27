"use client";

import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { ArrowLeft, X, Trash2 } from "lucide-react";

export default function HistorialCompras() {
  const [compras, setCompras] = useState<any[]>([]);
  const [compraSeleccionada, setCompraSeleccionada] = useState<any>(null);
  const [detalles, setDetalles] = useState<any[]>([]);
  const [esAdmin, setEsAdmin] = useState(false);

  useEffect(() => {
    fetchCompras();
    verificarRolAdmin();
  }, []);

  const verificarRolAdmin = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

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

  const fetchCompras = async () => {
    const { data, error } = await supabase
      .from('compras')
      .select(`
        id, 
        fecha, 
        total, 
        proveedor_id, 
        usuarios ( nombre )
      `)
      .order('fecha', { ascending: false });
    
    if (error) {
      console.error("Error al cargar compras:", error);
    } else {
      setCompras(data || []);
    }
  };

  const abrirDetalle = async (compra: any) => {
    setCompraSeleccionada(compra);
    const { data } = await supabase
      .from('detalle_compras')
      .select(`
        cantidad,
        costo_unitario,
        productos ( nombre )
      `)
      .eq('compra_id', compra.id);
    
    setDetalles(data || []);
  };

  const eliminarCompra = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();

    if (!confirm("¿Estás seguro de que deseas eliminar esta compra? Esta acción no se puede deshacer.")) {
      return;
    }

    const { error } = await supabase
      .from('compras')
      .delete()
      .eq('id', id);

    if (error) {
      console.error("Error al eliminar la compra:", error);
      alert("Hubo un error al eliminar la compra: " + error.message);
    } else {
      setCompras(compras.filter(c => c.id !== id));
    }
  };

  return (
    <div className="p-6 md:p-12 max-w-5xl mx-auto">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-black text-gray-900">Historial de Compras</h1>
        <a href="/compras" className="flex items-center gap-2 bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100 hover:bg-gray-50">
          <ArrowLeft size={18} /> Volver
        </a>
      </header>

      <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
        <table className="w-full text-left">
          <thead className="bg-gray-50 uppercase text-[10px] font-black text-gray-400">
            <tr>
              <th className="p-6">Fecha</th>
              <th className="p-6">Usuario</th>
              <th className="p-6">ID Proveedor</th>
              <th className="p-6 text-right">Total</th>
              {esAdmin && <th className="p-6 text-center">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {compras.map(c => (
              <tr 
                key={c.id} 
                onClick={() => abrirDetalle(c)} 
                className="hover:bg-emerald-50 cursor-pointer transition"
              >
                <td className="p-6 font-medium text-gray-600 text-sm">
                  {new Date(c.fecha).toLocaleDateString()}
                </td>
                <td className="p-6 font-bold text-gray-700">{c.usuarios?.nombre || "Sin usuario"}</td>
                <td className="p-6 font-bold text-gray-700">{c.proveedor_id || "N/A"}</td>
                <td className="p-6 font-black text-emerald-600 text-right text-lg">${Number(c.total).toFixed(2)}</td>
                
                {esAdmin && (
                  <td className="p-6 text-center">
                    <button 
                      onClick={(e) => eliminarCompra(e, c.id)}
                      className="p-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all shadow-sm"
                      title="Eliminar compra"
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
      {compraSeleccionada && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white p-8 rounded-3xl w-full max-w-sm shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-black text-xl">Detalle Compra #{compraSeleccionada.id}</h2>
              <button onClick={() => setCompraSeleccionada(null)}><X size={24}/></button>
            </div>
            
            <div className="space-y-3">
              {detalles.map((d, i) => (
                <div key={i} className="flex justify-between py-2 border-b border-gray-100">
                  <span className="font-bold text-gray-700">
                    {d.productos?.nombre || "Producto"} <span className="text-gray-400 font-normal">x{d.cantidad}</span>
                  </span>
                  <span className="font-black text-emerald-600">${Number(d.costo_unitario).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t-2 border-gray-100 text-right">
              <p className="text-3xl font-black text-emerald-600">${Number(compraSeleccionada.total).toFixed(2)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}