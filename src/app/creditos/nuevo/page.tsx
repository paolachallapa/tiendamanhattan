"use client";
import { useState, useEffect, Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';

function NuevoCreditoContent() {
  const searchParams = useSearchParams(); // 2. INICIALIZAR
  const clienteDesdeUrl = searchParams.get('cliente');
  const [nombreCliente, setNombreCliente] = useState('');
  const [productos, setProductos] = useState<any[]>([]);
  const [carrito, setCarrito] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    if (clienteDesdeUrl) {
      setNombreCliente(clienteDesdeUrl);
    }
  }, [clienteDesdeUrl]);

  useEffect(() => {
    const fetchProductos = async () => {
      const { data } = await supabase.from('productos').select('*').gt('stock_actual', 0);
      if (data) setProductos(data);
    };
    fetchProductos();
  }, []);

  const actualizarCantidad = (id: string, delta: number) => {
    setCarrito(carrito.map(p => {
      if (p.id === id) {
        const nuevaCantidad = Math.max(1, p.cantidad + delta);
        return { ...p, cantidad: nuevaCantidad };
      }
      return p;
    }));
  };

  const removerDelCarrito = (id: string) => {
    setCarrito(carrito.filter(p => p.id !== id));
  };

  const registrarCredito = async () => {
    if (!nombreCliente || carrito.length === 0) return alert("Completa el cliente y agrega productos");

    const { data: { user } } = await supabase.auth.getUser();
    const total = carrito.reduce((acc, p) => acc + (p.precio_venta * p.cantidad), 0);
    
    const { data: credito, error: errCredito } = await supabase
      .from('creditos')
      .insert([{ nombre_cliente: nombreCliente, total_credito: total, usuario_id: user?.id }])
      .select();

    if (errCredito) return alert("Error al crear crédito");

    const detalles = carrito.map(p => ({
      credito_id: credito[0].id,
      producto_id: p.id,
      cantidad: p.cantidad,
      precio_unitario: p.precio_venta
    }));

    await supabase.from('detalle_creditos').insert(detalles);
    alert("Crédito registrado correctamente.");
    router.push('/creditos/lista');
  };

  const totalCalculado = carrito.reduce((acc, p) => acc + (p.precio_venta * p.cantidad), 0);

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
       <header className="mb-8 flex justify-between items-center">
         <a href="/creditos" className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100">← Volver</a>
           <h1 className="text-4xl font-black text-slate-900 tracking-tight"></h1>
         <a  className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black"></a>
      </header>
       
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-black text-slate-900 tracking-tight">Nuevo Fío</h1>
        <p className="text-slate-500 font-medium">Registra una nueva cuenta por cobrar</p>
      </div>
      
      {/* Input Cliente */}
      <div className="mb-6">
        <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wider">Cliente</label>
        <input 
          className="w-full bg-white border-2 border-slate-200 p-4 rounded-2xl focus:border-indigo-500 outline-none transition-all shadow-sm"
          placeholder="Nombre completo del cliente"
          value={nombreCliente}
          onChange={(e) => setNombreCliente(e.target.value)}
        />
      </div>

      {/* Selector Productos */}
      <div className="mb-8">
        <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wider">Agregar Productos</label>
        <select 
          className="w-full bg-white border-2 border-slate-200 p-4 rounded-2xl outline-none focus:border-indigo-500 cursor-pointer shadow-sm"
          onChange={(e) => {
            const prod = productos.find(p => p.id == e.target.value);
            if (prod && !carrito.find(p => p.id === prod.id)) {
              setCarrito([...carrito, { ...prod, cantidad: 1 }]);
            }
          }}
        >
          <option value="">Seleccionar productos de la lista...</option>
          {productos.map(p => <option key={p.id} value={p.id}>{p.nombre} - Bs {p.precio_venta}</option>)}
        </select>
      </div>

      {/* Lista del Carrito */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 mb-8 shadow-sm">
        <h2 className="font-black text-slate-800 mb-4 flex items-center gap-2">
           Productos en Fío
           <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full text-xs">{carrito.length}</span>
        </h2>
        
        {carrito.length > 0 ? (
          <div className="space-y-4">
            {carrito.map((p, i) => (
              <div key={i} className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl">
                <span className="font-semibold text-slate-700">{p.nombre}</span>
                <div className="flex items-center gap-4">
                  <div className="flex items-center bg-white rounded-lg border border-slate-200">
                    <button onClick={() => actualizarCantidad(p.id, -1)} className="px-3 py-1 hover:bg-slate-100 font-bold">-</button>
                    <span className="px-3 font-black text-indigo-600">{p.cantidad}</span>
                    <button onClick={() => actualizarCantidad(p.id, 1)} className="px-3 py-1 hover:bg-slate-100 font-bold">+</button>
                  </div>
                  <button onClick={() => removerDelCarrito(p.id)} className="text-red-400 hover:text-red-600 transition-colors font-bold text-sm">Eliminar</button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 text-slate-400 italic">
            No hay productos seleccionados.
          </div>
        )}
      </div>

      {/* Botón Final */}
      <button 
        onClick={registrarCredito} 
        disabled={carrito.length === 0}
        className={`w-full p-5 rounded-2xl font-black text-lg transition-all shadow-lg flex justify-between items-center ${carrito.length > 0 ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
      >
        <span>Confirmar Préstamo</span>
        <span className="bg-white/20 px-4 py-1 rounded-xl">Bs {totalCalculado.toFixed(2)}</span>
      </button>
    </div>
  );
}

export default function NuevoCreditoPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center font-bold text-slate-500">Cargando formulario...</div>}>
      <NuevoCreditoContent />
    </Suspense>
  );
}
