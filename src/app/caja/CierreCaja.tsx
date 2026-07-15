"use client";
import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/navigation';

export default function CierreCaja({ cajaId, onCierreExitoso }: { cajaId: string, onCierreExitoso: () => void }) {
  const [montoCierre, setMontoCierre] = useState('');
  const [cargando, setCargando] = useState(false);
  const router = useRouter();

  const handleCerrarCaja = async () => {
    if (!montoCierre) return alert("Ingresa el monto final");
    setCargando(true);

    const { error } = await supabase
      .from('caja')
      .update({ 
        estado: 'cerrada', 
        monto_cierre: parseFloat(montoCierre),
        fecha_cierre: new Date().toISOString() 
      })
      .eq('id', cajaId);

    if (error) {
      alert("Error al cerrar caja: " + error.message);
    } else {
      alert("Caja cerrada correctamente");
      onCierreExitoso(); // Avisa a la página principal para recargar
    }
    setCargando(false);
  };

  return (
    <div className="bg-white p-8 rounded-3xl shadow-xl border-2 border-rose-100">
      <h2 className="text-2xl font-black mb-4 text-rose-600">Cerrar Caja</h2>
      <input 
        type="number"
        className="w-full bg-gray-100 p-4 rounded-2xl mb-4 font-bold"
        placeholder="Monto final en caja..."
        value={montoCierre}
        onChange={(e) => setMontoCierre(e.target.value)}
      />
      <button 
        onClick={handleCerrarCaja}
        disabled={cargando}
        className="w-full bg-rose-600 text-white py-4 rounded-2xl font-black hover:bg-rose-700 transition disabled:opacity-50"
      >
        {cargando ? 'Procesando...' : 'Confirmar Cierre'}
      </button>
    </div>
  );
}