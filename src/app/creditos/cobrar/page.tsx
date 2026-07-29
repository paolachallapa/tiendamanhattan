'use client';
import { useState, useEffect, Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';

function CobrarContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nombreCliente = searchParams.get('cliente');
  
  const [procesando, setProcesando] = useState(false);
  const [montoEfectivo, setMontoEfectivo] = useState<number>(0);
  const [montoQR, setMontoQR] = useState<number>(0);
  const [saldoPendiente, setSaldoPendiente] = useState<number>(0);

  // Cargar saldo pendiente al iniciar
  useEffect(() => {
    const fetchSaldo = async () => {
      if (!nombreCliente) return;
      
      const { data, error } = await supabase
        .from('creditos')
        .select('total_credito')
        .eq('nombre_cliente', nombreCliente)
        .eq('estado', 'pendiente');

      if (!error && data) {
        const total = data.reduce((sum, item) => sum + Number(item.total_credito), 0);
        setSaldoPendiente(total);
      }
    };
    fetchSaldo();
  }, [nombreCliente]);

  const realizarCobro = async () => {
    if (!nombreCliente) return;
    const totalCobrado = montoEfectivo + montoQR;
    if (totalCobrado <= 0) return alert("El monto debe ser mayor a 0");

    setProcesando(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: cajaAbierta } = await supabase
        .from('caja')
        .select('id')
        .eq('responsable_id', user?.id)
        .eq('estado', 'abierta')
        .single();

      if (!cajaAbierta) throw new Error("No hay caja abierta.");

      const { data: creditos } = await supabase
        .from('creditos')
        .select(`id, detalle_creditos(cantidad, precio_unitario, productos(categoria))`)
        .eq('nombre_cliente', nombreCliente)
        .eq('estado', 'pendiente');

      if (!creditos || creditos.length === 0) throw new Error("No hay saldos pendientes.");

      // Registrar pago
      const { error: errorPago } = await supabase.from('pagos_creditos').insert([{
        credito_id: creditos[0].id,
        caja_id: cajaAbierta.id,
        total: totalCobrado,
        monto_efectivo: montoEfectivo,
        monto_qr: montoQR
      }]);
      if (errorPago) throw errorPago;

      // Registrar movimientos
      const movimientos: any[] = [];
      creditos.forEach(credito => {
        credito.detalle_creditos.forEach((item: any) => {
          movimientos.push({
            tipo: 'VENTA', 
            categoria: item.productos?.categoria || 'otros',
            monto: item.cantidad * item.precio_unitario,
            usuario_id: user?.id,
            monto_efectivo: montoEfectivo,
            monto_qr: montoQR,
            caja_id: cajaAbierta.id
          });
        });
      });
      await supabase.from('movimientos_caja').insert(movimientos);

      // Marcar como pagado
      await supabase
        .from('creditos')
        .update({ estado: 'pagado', fecha_finalizacion: new Date().toISOString() })
        .eq('nombre_cliente', nombreCliente)
        .eq('estado', 'pendiente');

      alert("Cobro registrado exitosamente");
      router.push('/creditos');
      
    } catch (error: any) {
      alert("Error: " + error.message);
    } finally {
      setProcesando(false);
    }
  };

  if (!nombreCliente) return <div className="p-6">Error: Cliente no especificado.</div>;

  return (
    <div className="p-6 max-w-lg mx-auto">
      <div className="bg-white p-8 rounded-3xl shadow-lg border border-slate-100">
        <h1 className="text-2xl font-black text-slate-800 mb-2 text-center">Cobrar a: {nombreCliente}</h1>
        
        {/* Visualización del saldo pendiente */}
        <div className="bg-slate-50 p-4 rounded-2xl mb-6 text-center border border-slate-100">
          <p className="text-xs font-bold text-slate-400 uppercase">Saldo Pendiente</p>
          <p className="text-4xl font-black text-indigo-600">${saldoPendiente.toFixed(2)}</p>
        </div>
        
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">EFECTIVO</label>
            <input type="number" placeholder="0" className="w-full p-4 bg-gray-100 rounded-2xl font-bold" value={montoEfectivo || ''} onWheel={(e) => (e.target as HTMLInputElement).blur()} onChange={e => setMontoEfectivo(Number(e.target.value))} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">QR</label>
            <input type="number" placeholder="0" className="w-full p-4 bg-gray-100 rounded-2xl font-bold" value={montoQR || ''} onWheel={(e) => (e.target as HTMLInputElement).blur()} onChange={e => setMontoQR(Number(e.target.value))} />
          </div>
        </div>

        <p className="text-xl font-bold text-center mb-6 text-slate-700">Total ingresado: ${(montoEfectivo + montoQR).toFixed(2)}</p>

        <div className="flex gap-4">
          <button onClick={() => router.back()} className="flex-1 bg-slate-100 py-4 rounded-2xl font-black text-slate-600">Cancelar</button>
          <button onClick={realizarCobro} disabled={procesando} className="flex-1 bg-green-500 text-white py-4 rounded-2xl font-black hover:bg-green-600">
            {procesando ? 'Procesando...' : 'Confirmar Cobro'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CobrarPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center font-bold text-slate-500">Cargando...</div>}>
      <CobrarContent />
    </Suspense>
  );
}
