"use client";
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function ProductoForm({ formData, setFormData, editando, loading, onSubmit, onCancel }: any) {
  const [proveedores, setProveedores] = useState<any[]>([]);
  const categorias = ['bebidas', 'snacks', 'helados', 'otros'];

  useEffect(() => {
    const fetchProveedores = async () => {
      const { data } = await supabase.from('proveedores').select('id, nombre');
      if (data) setProveedores(data);
    };
    fetchProveedores();
  }, []);

  return (
    <div className="bg-white rounded-3xl shadow-xl p-8 border border-white">
      <h2 className="text-xl font-black mb-6">{editando ? 'Editar Producto' : 'Nuevo Producto'}</h2>
      <form onSubmit={onSubmit} className="space-y-4">
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Nombre */}
          <div>
            <label className="block text-xs font-black uppercase text-slate-400 mb-1">Nombre</label>
            <input 
              className="w-full bg-gray-100 rounded-2xl p-4 font-bold outline-none focus:border-indigo-500" 
              placeholder="Nombre" 
              value={formData.nombre} 
              onChange={e => setFormData({...formData, nombre: e.target.value})} 
              required 
            />
          </div>
          
          {/* Categoría */}
          <div>
            <label className="block text-xs font-black uppercase text-slate-400 mb-1">Categoría</label>
            <select 
              className="w-full bg-gray-100 rounded-2xl p-4 font-bold text-gray-700 outline-none focus:border-indigo-500" 
              value={formData.categoria} 
              onChange={e => setFormData({...formData, categoria: e.target.value})}
              required
            >
              <option value="">Selecciona una categoría</option>
              {categorias.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Proveedor */}
        <div>
          <label className="block text-xs font-black uppercase text-slate-400 mb-1">Proveedor</label>
          <select 
            className="w-full bg-gray-100 rounded-2xl p-4 font-bold text-gray-700 outline-none focus:border-indigo-500"
            value={formData.proveedor_id || ''}
            onChange={e => setFormData({...formData, proveedor_id: e.target.value})}
            required
          >
            <option value="">Selecciona un proveedor</option>
            {proveedores.map((prov) => (
              <option key={prov.id} value={prov.id}>{prov.nombre}</option>
            ))}
          </select>
        </div>

        {/* Campos numéricos */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-black uppercase text-slate-400 mb-1">P. Compra</label>
            <input type="number" className="w-full bg-gray-100 rounded-2xl p-4 font-bold outline-none focus:border-indigo-500" placeholder="P. Compra" value={formData.precio_compra} onChange={e => setFormData({...formData, precio_compra: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-black uppercase text-slate-400 mb-1">P. Venta</label>
            <input type="number" className="w-full bg-gray-100 rounded-2xl p-4 font-bold outline-none focus:border-indigo-500" placeholder="P. Venta" value={formData.precio_venta} onChange={e => setFormData({...formData, precio_venta: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-black uppercase text-slate-400 mb-1">Stock</label>
            <input type="number" className="w-full bg-gray-100 rounded-2xl p-4 font-bold outline-none focus:border-indigo-500" placeholder="Stock" value={formData.stock_actual} onChange={e => setFormData({...formData, stock_actual: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-black uppercase text-slate-400 mb-1">Stock Mínimo</label>
            <input type="number" className="w-full bg-gray-100 rounded-2xl p-4 font-bold outline-none focus:border-indigo-500" placeholder="Stock Mínimo" value={formData.stock_minimo} onChange={e => setFormData({...formData, stock_minimo: e.target.value})} />
          </div>
        </div>

        {/* Descripción */}
        <div>
          <label className="block text-xs font-black uppercase text-slate-400 mb-1">Descripción</label>
          <textarea className="w-full bg-gray-100 rounded-2xl p-4 font-bold outline-none focus:border-indigo-500 resize-none h-24" placeholder="Descripción" value={formData.descripcion} onChange={e => setFormData({...formData, descripcion: e.target.value})} />
        </div>
        
        <div className="flex gap-4 pt-2">
          <button disabled={loading} className="flex-1 bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 transition">
            {loading ? 'Procesando...' : (editando ? 'Guardar Cambios' : 'Crear Producto')}
          </button>
          
          {editando && (
            <button 
              type="button" 
              onClick={onCancel} 
              className="px-8 bg-gray-100 text-gray-600 font-black rounded-2xl hover:bg-gray-200 transition"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>
    </div>
  );
}