"use client";

import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { ShoppingBag, Trash2, PlusCircle, Check } from "lucide-react";

export default function ComprasPage() {
  const [productos, setProductos] = useState<any[]>([]);
  const [proveedores, setProveedores] = useState<any[]>([]);
  const [carrito, setCarrito] = useState<any[]>([]);
  const [procesando, setProcesando] = useState(false);
  const [proveedorSeleccionado, setProveedorSeleccionado] = useState('');
  
  const [montoEfectivo, setMontoEfectivo] = useState(0);
  const [montoQr, setMontoQr] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      const [prodRes, provRes] = await Promise.all([
        supabase.from('productos').select('*'),
        supabase.from('proveedores').select('*')
      ]);
      if (prodRes.data) setProductos(prodRes.data);
      if (provRes.data) setProveedores(provRes.data);
    };
    fetchData();
  }, []);

  const agregarAlCarrito = (producto: any) => {
    setCarrito([...carrito, { ...producto, cantidad: 1, costo_unitario: 0 }]);
  };

  const eliminarDelCarrito = (index: number) => {
    setCarrito(carrito.filter((_, i) => i !== index));
  };

  const actualizarItem = (index: number, campo: string, valor: number) => {
    const nuevoCarrito = [...carrito];
    nuevoCarrito[index][campo] = valor;
    setCarrito(nuevoCarrito);
  };

  const calcularTotal = () => {
    return carrito.reduce((sum, item) => sum + (item.cantidad * item.costo_unitario), 0);
  };

  // Función para registrar los movimientos por categoría en la tabla movimientos_caja
  const registrarMovimientos = async (items: any[], userId: string) => {
    const resumen = items.reduce((acc, item) => {
      const cat = item.categoria || 'otros'; 
      acc[cat] = (acc[cat] || 0) + (item.cantidad * item.costo_unitario);
      return acc;
    }, {});
const { data: { user } } = await supabase.auth.getUser();

    // 1. OBTENER EL ID DE LA CAJA ABIERTA ACTUAL
    const { data: cajaAbierta, error: cajaError } = await supabase
      .from('caja')
      .select('id')
      .eq('estado', 'abierta')
      .eq('responsable_id', user?.id)
      .single();

    if (cajaError || !cajaAbierta) {
      setProcesando(false);
      return alert("No hay una caja abierta. Por favor, abre caja antes de realizar compras.");
    }

    const movimientos = Object.entries(resumen).map(([categoria, monto]) => ({
      tipo: 'COMPRA',
      categoria,
      monto,
      monto_efectivo: montoEfectivo,
      monto_qr: montoQr,
      usuario_id: userId,
      caja_id: cajaAbierta.id
    }));

    await supabase.from('movimientos_caja').insert(movimientos);
  };

  const finalizarCompra = async () => {
    const total = calcularTotal();
    if (carrito.length === 0 || !proveedorSeleccionado) {
      return alert("Selecciona un proveedor y agrega productos.");
    }
    
    if (montoEfectivo + montoQr !== total) {
      return alert("La suma de Efectivo y QR debe ser igual al total de la compra.");
    }

    setProcesando(true);
    const { data: { user } } = await supabase.auth.getUser();

    // 1. OBTENER EL ID DE LA CAJA ABIERTA ACTUAL
    const { data: cajaAbierta, error: cajaError } = await supabase
      .from('caja')
      .select('id')
      .eq('estado', 'abierta')
      .eq('responsable_id', user?.id)
      .single();

    if (cajaError || !cajaAbierta) {
      setProcesando(false);
      return alert("No hay una caja abierta. Por favor, abre caja antes de realizar compras.");
    }

    // 2. Registrar cabecera INCLUYENDO EL caja_id
    const { data: compra, error: compraError } = await supabase
      .from('compras')
      .insert([{ 
        total: total, 
        usuario_id: user?.id,
        proveedor_id: proveedorSeleccionado,
        monto_efectivo: montoEfectivo,
        monto_qr: montoQr,
        caja_id: cajaAbierta.id // <--- AQUÍ ESTÁ LA SOLUCIÓN
      }])
      .select()
      .single();

    if (compraError) { 
      setProcesando(false); 
      console.error(compraError);
      return alert("Error al registrar la compra"); 
    }

    // El resto de tu código continúa igual...
    await registrarMovimientos(carrito, user?.id || '');

    for (const item of carrito) {
      await supabase.from('detalle_compras').insert([{
        compra_id: compra.id,
        producto_id: item.id,
        cantidad: item.cantidad,
        costo_unitario: item.costo_unitario
      }]);
    }

    setCarrito([]);
    setProveedorSeleccionado('');
    setMontoEfectivo(0);
    setMontoQr(0);
    setProcesando(false);
    alert("Compra registrada y movimientos guardados correctamente");
  };

  return (
    <div className="p-6 md:p-12 max-w-6xl mx-auto">
      <header className="mb-8 flex justify-between items-center">
         <a href="/dashboard" className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100">← Volver</a>
         <h1 className="text-4xl font-black">Registrar Compra</h1>
         <a href="/compras/historial" className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black">Historial</a>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-3xl shadow-xl">
          <h2 className="font-bold mb-4 flex items-center gap-2"><ShoppingBag size={20}/> Productos</h2>
          {productos.map(p => (
            <button key={p.id} onClick={() => agregarAlCarrito(p)} className="flex justify-between w-full p-4 bg-gray-50 mb-2 rounded-xl hover:bg-emerald-50">
              <span className="font-bold">{p.nombre}</span>
              <PlusCircle className="text-emerald-600" />
            </button>
          ))}
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-xl">
          <h2 className="font-bold mb-4">Detalle de Compra</h2>
          
          <div className="mb-6">
            <label className="block text-sm font-bold text-gray-700 mb-2">Proveedor</label>
            <select className="w-full p-3 bg-gray-50 border rounded-xl" value={proveedorSeleccionado} onChange={(e) => setProveedorSeleccionado(e.target.value)}>
              <option value="">Seleccione...</option>
              {proveedores.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-xs font-black uppercase text-gray-400">Efectivo</label>
              <input type="number" className="w-full p-3 bg-gray-50 rounded-xl" value={montoEfectivo} onChange={(e) => setMontoEfectivo(Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-xs font-black uppercase text-gray-400">QR</label>
              <input type="number" className="w-full p-3 bg-gray-50 rounded-xl" value={montoQr} onChange={(e) => setMontoQr(Number(e.target.value))} />
            </div>
          </div>

          {carrito.map((item, index) => (
            <div key={index} className="grid grid-cols-3 gap-2 py-2 border-b items-center">
              <span className="font-bold text-sm truncate">{item.nombre}</span>
              <input type="number" placeholder="Cant" className="w-full p-2 border rounded-lg" onChange={(e) => actualizarItem(index, 'cantidad', Number(e.target.value))} />
              <div className="flex items-center gap-2">
                <input type="number" placeholder="Costo" className="w-full p-2 border rounded-lg" onChange={(e) => actualizarItem(index, 'costo_unitario', Number(e.target.value))} />
                <button onClick={() => eliminarDelCarrito(index)} className="text-rose-500"><Trash2 size={18} /></button>
              </div>
            </div>
          ))}
          
          <div className="mt-6 space-y-4">
            <div className="text-2xl font-black text-right">Total: ${calcularTotal().toFixed(2)}</div>
            <button disabled={procesando} onClick={finalizarCompra} className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-black hover:bg-emerald-700 flex items-center justify-center gap-2 disabled:bg-gray-300">
              {procesando ? 'Procesando...' : <><Check /> Confirmar Compra</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}