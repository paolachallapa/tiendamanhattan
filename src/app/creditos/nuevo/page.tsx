"use client";
import { useState, useEffect, Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, PlusCircle, Trash2, ShoppingBag, Check } from 'lucide-react';

function NuevoCreditoContent() {
  const searchParams = useSearchParams();
  const clienteDesdeUrl = searchParams.get('cliente');
  const [nombreCliente, setNombreCliente] = useState('');
  const [productos, setProductos] = useState<any[]>([]);
  const [carrito, setCarrito] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [procesando, setProcesando] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (clienteDesdeUrl) {
      setNombreCliente(clienteDesdeUrl);
    }
  }, [clienteDesdeUrl]);

  useEffect(() => {
    const fetchProductos = async () => {
      const { data } = await supabase.from('productos').select('*').gt('stock_actual', 0);
      if (data) {
        // Guardamos también un 'stock_original' para saber el límite máximo real
        const productosConReferencia = data.map(p => ({
          ...p,
          stock_original: p.stock_actual
        }));
        setProductos(productosConReferencia);
      }
    };
    fetchProductos();
  }, []);

  const actualizarCantidad = (id: string, delta: number) => {
    // Buscamos cuánto hay de este producto en el carrito actualmente
    const itemEnCarrito = carrito.find(p => p.id === id);
    const productoRef = productos.find(p => p.id === id);

    if (!itemEnCarrito || !productoRef) return;

    const nuevaCantidadCarrito = itemEnCarrito.cantidad + delta;

    // Validar que no baje de 1 y que no supere el stock original disponible
    if (nuevaCantidadCarrito < 1) return;
    if (nuevaCantidadCarrito > productoRef.stock_original) {
      alert(`No hay suficiente stock disponible. Stock máximo: ${productoRef.stock_original}`);
      return;
    }

    // Actualizamos el carrito
    setCarrito(carrito.map(p => {
      if (p.id === id) {
        return { ...p, cantidad: nuevaCantidadCarrito };
      }
      return p;
    }));

    // Actualizamos el stock visual en tiempo real en la lista de productos
    setProductos(productos.map(p => {
      if (p.id === id) {
        return { ...p, stock_actual: p.stock_original - nuevaCantidadCarrito };
      }
      return p;
    }));
  };

  const removerDelCarrito = (id: string) => {
    const productoRef = productos.find(p => p.id === id);

    // Devolvemos el stock original al eliminar del carrito
    if (productoRef) {
      setProductos(productos.map(p => {
        if (p.id === id) {
          return { ...p, stock_actual: p.stock_original };
        }
        return p;
      }));
    }

    setCarrito(carrito.filter(p => p.id !== id));
  };

  const agregarAlCarrito = (prod: any) => {
    const itemEnCarrito = carrito.find(p => p.id === prod.id);

    if (!itemEnCarrito) {
      if (prod.stock_actual > 0) {
        setCarrito([...carrito, { ...prod, cantidad: 1 }]);
        // Reducimos el stock actual en pantalla
        setProductos(productos.map(p => p.id === prod.id ? { ...p, stock_actual: p.stock_actual - 1 } : p));
      }
    } else {
      if (itemEnCarrito.cantidad < prod.stock_original) {
        actualizarCantidad(prod.id, 1);
      } else {
        alert("Has alcanzado el límite del stock disponible para este producto.");
      }
    }
  };

  const registrarCredito = async () => {
    if (!nombreCliente || carrito.length === 0) return alert("Completa el cliente y agrega productos");

    setProcesando(true);
    const { data: { user } } = await supabase.auth.getUser();
    const total = carrito.reduce((acc, p) => acc + (p.precio_venta * p.cantidad), 0);
    
    const { data: credito, error: errCredito } = await supabase
      .from('creditos')
      .insert([{ nombre_cliente: nombreCliente, total_credito: total, usuario_id: user?.id }])
      .select();

    if (errCredito) {
      setProcesando(false);
      return alert("Error al crear crédito");
    }

    const detalles = carrito.map(p => ({
      credito_id: credito[0].id,
      producto_id: p.id,
      cantidad: p.cantidad,
      precio_unitario: p.precio_venta
    }));

    await supabase.from('detalle_creditos').insert(detalles);

    // Opcional: Si deseas que el stock se descuente automáticamente en la base de datos de Supabase al confirmar el crédito, puedes agregarlo aquí mediante un ciclo o llamada.

    setProcesando(false);
    alert("Crédito registrado correctamente.");
    router.push('/creditos/lista');
  };

  const totalCalculado = carrito.reduce((acc, p) => acc + (p.precio_venta * p.cantidad), 0);

  const productosFiltrados = productos.filter(p =>
    p.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="p-4 md:p-12 max-w-6xl mx-auto">
      <header className="mb-8 flex justify-between items-center">
        <a href="/creditos" className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100">← Volver</a>
      </header>
       
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-black text-slate-900 tracking-tight">Nuevo Fío</h1>
        <p className="text-slate-500 font-medium">Registra una nueva cuenta por cobrar</p>
      </div>
      
      {/* Grid Principal de 2 Columnas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Columna Izquierda: Cliente y Productos */}
        <div className="space-y-6">
          {/* Input Cliente */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
            <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wider">Cliente</label>
            <input 
              className="w-full bg-slate-50 border-2 border-slate-200 p-4 rounded-2xl focus:border-indigo-500 focus:bg-white outline-none transition-all shadow-sm font-medium"
              placeholder="Nombre completo del cliente"
              value={nombreCliente}
              onChange={(e) => setNombreCliente(e.target.value)}
            />
          </div>

          {/* Buscador y Selector de Productos */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col h-[480px]">
            <h2 className="font-bold mb-4 flex items-center gap-2 text-slate-800">
              <ShoppingBag size={20} /> Productos Disponibles
            </h2>
            
            <div className="relative mb-4">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                <Search size={18} />
              </span>
              <input
                type="text"
                placeholder="Buscar producto por nombre..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border-2 border-transparent rounded-2xl focus:border-indigo-500 focus:bg-white outline-none font-medium text-sm transition-all"
              />
            </div>

            <div className="overflow-y-auto flex-1 space-y-2 pr-1">
              {productosFiltrados.length === 0 ? (
                <p className="text-center text-slate-400 text-sm font-bold py-8">No se encontraron productos disponibles</p>
              ) : (
                productosFiltrados.map(p => {
                  const sinStockDisponible = p.stock_actual <= 0;

                  return (
                    <button 
                      key={p.id} 
                      disabled={sinStockDisponible}
                      onClick={() => agregarAlCarrito(p)} 
                      className={`flex justify-between items-center w-full p-3.5 rounded-xl transition-colors ${
                        sinStockDisponible 
                          ? 'bg-slate-100 opacity-50 cursor-not-allowed' 
                          : 'bg-slate-50 hover:bg-indigo-50'
                      }`}
                    >
                      <div className="flex flex-col text-left">
                        <span className="font-semibold text-slate-700">
                          {p.nombre} - <span className="text-indigo-600 font-bold">Bs {p.precio_venta}</span>
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          Stock disponible: <span className="text-slate-600 font-bold">{p.stock_actual}</span>
                        </span>
                      </div>
                      <PlusCircle className={`flex-shrink-0 ${sinStockDisponible ? 'text-slate-300' : 'text-indigo-600'}`} size={20} />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Carrito y Confirmación */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col h-[610px] justify-between">
          <div>
            <h2 className="font-black text-slate-800 mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2">Productos en Fío</span>
              <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs">{carrito.length} ítems</span>
            </h2>
            
            <div className="overflow-y-auto max-h-[360px] space-y-3 pr-1">
              {carrito.length > 0 ? (
                carrito.map((p, i) => {
                  const productoRef = productos.find(prod => prod.id === p.id);
                  return (
                    <div key={i} className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl">
                      <div className="flex flex-col truncate pr-2">
                        <span className="font-semibold text-slate-700 text-sm truncate">{p.nombre}</span>
                        <span className="text-xs text-slate-400">Bs {p.precio_venta} c/u (Stock rest.: {productoRef?.stock_actual})</span>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <div className="flex items-center bg-white rounded-xl border border-slate-200">
                          <button onClick={() => actualizarCantidad(p.id, -1)} className="px-2.5 py-1 hover:bg-slate-100 font-bold text-slate-600">-</button>
                          <span className="px-2.5 font-black text-indigo-600 text-sm">{p.cantidad}</span>
                          <button onClick={() => actualizarCantidad(p.id, 1)} className="px-2.5 py-1 hover:bg-slate-100 font-bold text-slate-600">+</button>
                        </div>
                        <button onClick={() => removerDelCarrito(p.id)} className="text-red-400 hover:text-red-600 transition-colors">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-16 text-slate-400 italic">
                  No hay productos seleccionados en el fío.
                </div>
              )}
            </div>
          </div>
          
          <div className="mt-4 space-y-4 border-t pt-4">
            <div className="text-2xl font-black text-right text-slate-900">
              Total: <span className="text-indigo-600">Bs {totalCalculado.toFixed(2)}</span>
            </div>
            
            <button 
              onClick={registrarCredito} 
              disabled={procesando || carrito.length === 0 || !nombreCliente.trim()}
              className={`w-full p-4 rounded-2xl font-black text-lg transition-all shadow-lg flex justify-between items-center ${
                carrito.length > 0 && nombreCliente.trim() && !procesando 
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95' 
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <span>{procesando ? 'Procesando...' : 'Confirmar Préstamo'}</span>
              <span className="bg-white/20 px-4 py-1 rounded-xl flex items-center gap-2">
                <Check size={18} /> Bs {totalCalculado.toFixed(2)}
              </span>
            </button>
          </div>
        </div>

      </div>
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