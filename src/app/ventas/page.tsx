"use client";

import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Trash2, ShoppingCart } from "lucide-react"; 

export default function VentasPage() {
  const [productos, setProductos] = useState<any[]>([]);
  const [carrito, setCarrito] = useState<any[]>([]);
  const [procesando, setProcesando] = useState(false);
  const [caja, setCaja] = useState<any>(null);
  
  const [montoEfectivo, setMontoEfectivo] = useState<number>(0);
  const [montoQR, setMontoQR] = useState<number>(0);

  useEffect(() => {
    const fetchData = async () => {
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
    setCarrito([...carrito, { ...producto, cantidad: 1 }]);
  };

  const eliminarDelCarrito = (index: number) => {
    setCarrito(carrito.filter((_, i) => i !== index));
  };

  const calcularTotal = () => {
    return carrito.reduce((sum, item) => sum + parseFloat(item.precio_venta), 0);
  };

  // Nueva función para registrar en movimientos_caja
  const registrarMovimientos = async (items: any[], userId: string) => {
    const resumen = items.reduce((acc, item) => {
      const cat = item.categoria || 'otros'; 
      acc[cat] = (acc[cat] || 0) + parseFloat(item.precio_venta);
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
    if (sumaPagos !== totalVenta) {
      return alert(`El total pagado ($${sumaPagos}) no coincide con el total de la venta ($${totalVenta})`);
    }

    setProcesando(true);
    const { data: { user } } = await supabase.auth.getUser();

    // 1. Registrar Venta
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

    // 2. Actualizar stock, detalle y registrar movimientos de caja
    await registrarMovimientos(carrito, user?.id || '');

    for (const item of carrito) {
      await supabase.from('productos').update({ stock_actual: item.stock_actual - 1 }).eq('id', item.id);
      await supabase.from('detalle_ventas').insert([{
        venta_id: venta.id,
        producto_id: item.id,
        cantidad: 1,
        precio_unitario: item.precio_venta
      }]);
    }

    setCarrito([]);
    setMontoEfectivo(0);
    setMontoQR(0);
    setProcesando(false);
    alert("Venta registrada exitosamente");
  };

  return (
    <div className="p-6 md:p-12 max-w-6xl mx-auto">
      <header className="mb-8 flex justify-between items-center">
        <a href="/dashboard" className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100">← Volver</a>
        <h1 className="text-4xl font-black">Nueva Venta</h1>
        <a href="/ventas/historial" className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black">Historial</a>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-3xl shadow-xl">
          <h2 className="font-bold mb-4 flex items-center gap-2"><ShoppingCart size={20}/> Productos</h2>
          {productos.map(p => (
            <button key={p.id} onClick={() => agregarAlCarrito(p)} className="flex justify-between w-full p-4 bg-gray-50 mb-2 rounded-xl hover:bg-indigo-50">
              <span className="font-bold">{p.nombre}</span>
              <span className="text-indigo-600 font-black">${p.precio_venta}</span>
            </button>
          ))}
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-xl">
          <h2 className="font-bold mb-4">Carrito</h2>
          {carrito.map((item, index) => (
            <div key={index} className="flex justify-between py-2 border-b">
              <span>{item.nombre}</span>
              <button onClick={() => eliminarDelCarrito(index)} className="text-rose-500"><Trash2 size={18} /></button>
            </div>
          ))}
          
          <div className="mt-6 space-y-4">
            <div className="text-2xl font-black text-right">Total: ${calcularTotal().toFixed(2)}</div>
            <div className="grid grid-cols-2 gap-4 mt-6">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">EFECTIVO</label>
                <input type="number" placeholder="0" className="w-full p-3 border-2 rounded-xl focus:border-emerald-500 outline-none" value={montoEfectivo || ''} onChange={(e) => setMontoEfectivo(Number(e.target.value))} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">QR</label>
                <input type="number" placeholder="0" className="w-full p-3 border-2 rounded-xl focus:border-indigo-500 outline-none" value={montoQR || ''} onChange={(e) => setMontoQR(Number(e.target.value))} />
              </div>
            </div>
            <button disabled={procesando || carrito.length === 0 || !caja} onClick={finalizarVenta} className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-black hover:bg-emerald-700">
              {procesando ? 'Procesando...' : 'Confirmar Venta'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}