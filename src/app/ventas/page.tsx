"use client";

import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Trash2, ShoppingCart, Search } from "lucide-react"; 

export default function VentasPage() {
  const [productos, setProductos] = useState<any[]>([]);
  const [carrito, setCarrito] = useState<any[]>([]);
  const [procesando, setProcesando] = useState(false);
  const [caja, setCaja] = useState<any>(null);
  const [busqueda, setBusqueda] = useState<string>("");
  
  const [montoEfectivo, setMontoEfectivo] = useState<number>(0);
  const [montoQR, setMontoQR] = useState<number>(0);

  useEffect(() => {
    const fetchData = async () => {
      // Traemos solo los productos que tengan stock mayor a 0
      const { data: prods } = await supabase.from('productos').select('*').gt('stock_actual', 0);
      if (prods) setProductos(prods);

      const { data: { user } } = await supabase.auth.getUser();
      const { data: cajaAbierta } = await supabase
        .from('caja')
        .select('*')
        .eq('responsable_id', user?.id)
        .eq('estado', 'abierta')
        .maybeSingle();
      
      setCaja(cajaAbierta);
    };
    fetchData();
  }, []);

  const agregarAlCarrito = (producto: any) => {
    // Ver cuántas unidades de este producto ya están en el carrito
    const itemEnCarrito = carrito.find(item => item.id === producto.id);
    const cantidadActualEnCarrito = itemEnCarrito ? itemEnCarrito.cantidad : 0;

    // Validar si superamos el stock disponible en la base de datos
    if (cantidadActualEnCarrito + 1 > producto.stock_actual) {
      return alert(`No hay más stock disponible para ${producto.nombre}. Stock actual: ${producto.stock_actual}`);
    }

    if (itemEnCarrito) {
      // Si ya está en el carrito, aumentamos su cantidad
      setCarrito(
        carrito.map(item => 
          item.id === producto.id ? { ...item, cantidad: item.cantidad + 1 } : item
        )
      );
    } else {
      // Si no está, lo agregamos con cantidad 1
      setCarrito([...carrito, { ...producto, cantidad: 1 }]);
    }
  };

  const eliminarDelCarrito = (index: number) => {
    setCarrito(carrito.filter((_, i) => i !== index));
  };

  const calcularTotal = () => {
    return carrito.reduce((sum, item) => sum + (parseFloat(item.precio_venta) * item.cantidad), 0);
  };

  const registrarMovimientos = async (items: any[], userId: string) => {
    const resumen = items.reduce((acc, item) => {
      const cat = item.categoria || 'otros'; 
      acc[cat] = (acc[cat] || 0) + (parseFloat(item.precio_venta) * item.cantidad);
      return acc;
    }, {});

    const movimientos = Object.entries(resumen).map(([categoria, monto]) => ({
      tipo: 'VENTA',
      categoria,
      monto,
      usuario_id: userId,
      monto_efectivo: montoEfectivo,
      monto_qr: montoQR,
      caja_id: caja.id
    }));

    await supabase.from('movimientos_caja').insert(movimientos);
  };

  const finalizarVenta = async () => {
    const totalVenta = calcularTotal();
    const sumaPagos = montoEfectivo + montoQR;

    if (carrito.length === 0 || !caja) return;
    if (Math.abs(sumaPagos - totalVenta) > 0.01) {
      return alert(`El total pagado ($${sumaPagos.toFixed(2)}) no coincide con el total de la venta ($${totalVenta.toFixed(2)})`);
    }

    setProcesando(true);
    const { data: { user } } = await supabase.auth.getUser();

    const { data: venta, error: ventaError } = await supabase
      .from('ventas')
      .insert([{ 
        total: totalVenta,
        monto_efectivo: montoEfectivo,
        monto_qr: montoQR,
        usuario_id: user?.id,
        caja_id: caja.id
      }])
      .select()
      .single();

    if (ventaError) {
      setProcesando(false);
      return alert("Error al registrar venta");
    }

    await registrarMovimientos(carrito, user?.id || '');

    for (const item of carrito) {
      // Descontar la cantidad exacta que se compró del carrito
      const nuevoStock = item.stock_actual - item.cantidad;
      await supabase.from('productos').update({ stock_actual: nuevoStock }).eq('id', item.id);
      
      await supabase.from('detalle_ventas').insert([{
        venta_id: venta.id,
        producto_id: item.id,
        cantidad: item.cantidad,
        precio_unitario: item.precio_venta
      }]);
    }

    setCarrito([]);
    setMontoEfectivo(0);
    setMontoQR(0);
    setProcesando(false);
    alert("Venta registrada exitosamente");
    
    // Recargar los productos para actualizar el stock visible en pantalla
    const { data: prods } = await supabase.from('productos').select('*').gt('stock_actual', 0);
    if (prods) setProductos(prods);
  };

  // Filtrar productos según el texto ingresado en el buscador
  const productosFiltrados = productos.filter(p =>
    p.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="p-6 md:p-12 max-w-6xl mx-auto">
      <header className="mb-8 flex justify-between items-center">
        <a href="/dashboard" className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100">← Volver</a>
        <h1 className="text-4xl font-black">Nueva Venta</h1>
        <a href="/ventas/historial" className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black">Historial</a>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Columna de Productos */}
        <div className="bg-white p-6 rounded-3xl shadow-xl flex flex-col h-[600px]">
          <h2 className="font-bold mb-4 flex items-center gap-2"><ShoppingCart size={20}/> Productos</h2>
          
          <div className="relative mb-4">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
              <Search size={18} />
            </span>
            <input
              type="text"
              placeholder="Buscar producto..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:border-indigo-500 focus:bg-white outline-none font-medium text-sm transition-all"
            />
          </div>

          <div className="overflow-y-auto flex-1 pr-1 space-y-2">
            {productosFiltrados.length === 0 ? (
              <p className="text-center text-gray-400 text-sm font-bold py-8">No se encontraron productos con stock</p>
            ) : (
              productosFiltrados.map(p => {
                // Calcular cuánto stock queda disponible restando lo que ya se añadió al carrito
                const enCarrito = carrito.find(item => item.id === p.id)?.cantidad || 0;
                const stockDisponible = p.stock_actual - enCarrito;
                const sinStock = stockDisponible <= 0;

                return (
                  <button 
                    key={p.id} 
                    onClick={() => !sinStock && agregarAlCarrito(p)} 
                    disabled={sinStock}
                    className={`flex justify-between items-center w-full p-4 rounded-xl transition-colors ${
                      sinStock ? 'bg-gray-100 opacity-50 cursor-not-allowed' : 'bg-gray-50 hover:bg-indigo-50'
                    }`}
                  >
                    <div className="text-left">
                      <span className="font-bold block">{p.nombre}</span>
                      <span className={`text-xs font-semibold ${sinStock ? 'text-rose-500' : 'text-gray-400'}`}>
                        Stock disp: {stockDisponible}
                      </span>
                    </div>
                    <span className="text-indigo-600 font-black">${p.precio_venta}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Columna del Carrito */}
        <div className="bg-white p-6 rounded-3xl shadow-xl flex flex-col h-[600px] justify-between">
          <div>
            <h2 className="font-bold mb-4">Carrito</h2>
            <div className="overflow-y-auto max-h-[220px] space-y-2 pr-1">
              {carrito.length === 0 ? (
                <p className="text-center text-gray-400 text-sm font-bold py-8">El carrito está vacío</p>
              ) : (
                carrito.map((item, index) => (
                  <div key={index} className="flex justify-between items-center py-2 px-3 bg-gray-50 rounded-xl">
                    <div className="flex flex-col">
                      <span className="font-medium text-sm">{item.nombre}</span>
                      <span className="text-xs text-gray-500 font-bold">Cant: {item.cantidad} x ${item.precio_venta}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-sm">${(item.cantidad * item.precio_venta).toFixed(2)}</span>
                      <button onClick={() => eliminarDelCarrito(index)} className="text-rose-500 hover:text-rose-700"><Trash2 size={18} /></button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          
          <div className="mt-6 space-y-4 border-t pt-4">
            <div className="text-2xl font-black text-right">Total: ${calcularTotal().toFixed(2)}</div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">EFECTIVO</label>
                <input type="number" placeholder="0" className="w-full p-3 border-2 rounded-xl focus:border-emerald-500 outline-none" value={montoEfectivo || ''} onWheel={(e) => (e.target as HTMLInputElement).blur()} onChange={(e) => setMontoEfectivo(Number(e.target.value))} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">QR</label>
                <input type="number" placeholder="0" className="w-full p-3 border-2 rounded-xl focus:border-indigo-500 outline-none" value={montoQR || ''} onWheel={(e) => (e.target as HTMLInputElement).blur()} onChange={(e) => setMontoQR(Number(e.target.value))} />
              </div>
            </div>
            <button disabled={procesando || carrito.length === 0 || !caja} onClick={finalizarVenta} className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-black hover:bg-emerald-700 disabled:opacity-50">
              {procesando ? 'Procesando...' : 'Confirmar Venta'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}