"use client";
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import ProductoForm from './ProductoForm';
import InventarioTable from './InventarioTable';
import ProveedorManager from './ProveedorManager';

export default function InventarioPage() {
  const [productos, setProductos] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [busqueda, setBusqueda] = useState('');
  
  const [formData, setFormData] = useState({ 
    nombre: '', 
    descripcion: '',
    precio_compra: '',
    precio_venta: '', 
    stock_actual: '', 
    stock_minimo: '',
    categoria: '' ,
    proveedor_id: ''
  });
  
  const [editando, setEditando] = useState<any | null>(null);

  const fetchProductos = async () => {
    // Obtenemos productos y el nombre de su proveedor relacionado
    const { data } = await supabase.from('productos').select('*, proveedores(nombre)');
    if (data) setProductos(data);
  };

  useEffect(() => { fetchProductos(); }, []);

  // Filtrado de productos según el texto de búsqueda
  const productosFiltrados = productos.filter(p => 
    p.nombre.toLowerCase().includes(busqueda.toLowerCase()) || 
    (p.categoria && p.categoria.toLowerCase().includes(busqueda.toLowerCase()))
  );

 const handleUpsert = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (Number(formData.precio_compra) < 0 || Number(formData.precio_venta) < 0) {
      alert("Los precios no pueden ser negativos");
      return;
    }

    setLoading(true);

    // Preparamos un objeto limpio SOLO con las columnas reales de la tabla 'productos'
    const datosAEnviar = {
      nombre: formData.nombre,
      descripcion: formData.descripcion,
      precio_compra: formData.precio_compra === '' ? 0 : Number(formData.precio_compra),
      precio_venta: formData.precio_venta === '' ? 0 : Number(formData.precio_venta),
      stock_actual: formData.stock_actual === '' ? 0 : Number(formData.stock_actual),
      stock_minimo: formData.stock_minimo === '' ? 0 : Number(formData.stock_minimo),
      categoria: formData.categoria,
      proveedor_id: formData.proveedor_id || null
    };

    if (editando) {
      const { error } = await supabase.from('productos').update(datosAEnviar).eq('id', editando.id);
      if (error) {
        console.error("Error al actualizar:", error.message);
        alert("Error al actualizar el producto: " + error.message);
      } else {
        setMensaje('Producto actualizado correctamente');
      }
    } else {
      const { error } = await supabase.from('productos').insert([datosAEnviar]);
      if (error) {
        console.error("Error al registrar:", error.message);
        alert("Error al registrar el producto: " + error.message);
      } else {
        setMensaje('Producto registrado exitosamente');
      }
    }

    setLoading(false);
    setEditando(null);
    setFormData({ nombre: '', descripcion: '', precio_compra: '', precio_venta: '', stock_actual: '', stock_minimo: '', categoria: '', proveedor_id: '' });
    fetchProductos();

    setTimeout(() => setMensaje(''), 3000);
  };

  const updateStock = async (p: any, delta: number) => {
    const nuevoStock = Number(p.stock_actual) + delta;
    if (nuevoStock < 0) return; // Evitar stock negativo
    
    await supabase.from('productos').update({ stock_actual: nuevoStock }).eq('id', p.id);
    fetchProductos();
  };

  const eliminar = async (id: number) => {
    if (confirm('¿Estás seguro de eliminar este producto?')) {
      await supabase.from('productos').delete().eq('id', id);
      fetchProductos();
    }
  };

  return (
    <div className="p-6 md:p-12 max-w-7xl mx-auto">
      <header className="mb-10 flex justify-between items-center">
           <a href="/dashboard" className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100">← Volver</a>
        <h1 className="text-4xl font-black text-gray-900">Inventario</h1>
        <a  className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100"></a>
      </header>

      {mensaje && (
        <div className="bg-emerald-500 text-white p-4 rounded-2xl mb-8 font-bold text-center shadow-lg">
          {mensaje}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        <div className="lg:col-span-2">
          <ProductoForm 
            formData={formData} 
            setFormData={setFormData} 
            editando={editando} 
            loading={loading}
            onSubmit={handleUpsert} 
            onCancel={() => {
              setEditando(null);
              setFormData({ nombre: '', descripcion: '', precio_compra: '', precio_venta: '', stock_actual: '', stock_minimo: '', categoria: '', proveedor_id: '' });
            }} 
          />
        </div>

        <div className="lg:col-span-1">
          <ProveedorManager />
        </div>
      </div>

      <section>
        <input 
          className="w-full mb-6 p-4 rounded-2xl border border-gray-200 shadow-sm focus:ring-2 focus:ring-indigo-500 outline-none" 
          placeholder="Buscar producto o categoría..." 
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)} 
        />

        <InventarioTable 
          productos={productosFiltrados}
          onEdit={(p: any) => { 
            setEditando(p); 
            setFormData(p); 
            window.scrollTo({ top: 0, behavior: 'smooth' }); 
          }} 
          onDelete={eliminar} 
          onUpdateStock={updateStock} 
        />
      </section>
    </div>
  );
}