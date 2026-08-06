"use client";
import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/navigation';

export default function CierreCaja({ 
  cajaId, 
  totalEsperado, 
  totalesPorCategoria, // 1. Recibimos los totales por categoría como prop
  onCierreExitoso 
}: { 
  cajaId: number, // Cambiado a number porque tu id de caja es integer
  totalEsperado: number, 
  totalesPorCategoria: Array<{ nombre: string; efectivo: number; qr: number; total: number }>,
  onCierreExitoso: () => void 
}) {
  const [montoCierre, setMontoCierre] = useState('');
  const [cargando, setCargando] = useState(false);
  const [modal, setModal] = useState<{ texto: string; tipo: 'error' | 'exito' } | null>(null);
  const router = useRouter();

  const handleCerrarCaja = async () => {
    setModal(null);
    if (!montoCierre) {
      setModal({ texto: "Por favor, ingresa el monto final en caja.", tipo: 'error' });
      return;
    }
    
    const montoIngresado = parseFloat(montoCierre);

    if (montoIngresado !== totalEsperado) {
      setModal({
        texto: `El monto ingresado (Bs${montoIngresado.toFixed(2)}) no coincide con el Total en Caja esperado (Bs${totalEsperado.toFixed(2)}). Revisa el MONTO TOTAL EN CAJA.`,
        tipo: 'error'
      });
      return;
    }

    setCargando(true);

    // 2. Actualizamos el estado principal de la caja
    const { error: errorCaja } = await supabase
      .from('caja')
      .update({ 
        estado: 'cerrada', 
        monto_cierre: montoIngresado,
        fecha_cierre: new Date().toISOString() 
      })
      .eq('id', cajaId);

    if (errorCaja) {
      setModal({ texto: "Error al cerrar caja: " + errorCaja.message, tipo: 'error' });
      setCargando(false);
      return;
    }

    // 3. Guardamos la "foto" del desglose por categorías en la nueva tabla
    if (totalesPorCategoria && totalesPorCategoria.length > 0) {
      const registrosCategorias = totalesPorCategoria.map((cat) => ({
        caja_id: cajaId,
        categoria: cat.nombre,
        efectivo: cat.efectivo,
        qr: cat.qr,
        total: cat.total,
      }));

      const { error: errorCategorias } = await supabase
        .from('caja_categorias_cierre')
        .insert(registrosCategorias);

      if (errorCategorias) {
        // Muestra una alerta explícita para ver el error exacto si ocurre
        alert("Error al guardar categorías: " + errorCategorias.message);
        console.error("Error detallado:", errorCategorias);
        setCargando(false);
        return;
        // Opcional: Podrías avisar que cerró pero hubo un fallo menor en categorías, o dejarlo pasar
      }
    }

    setModal({ texto: "¡Caja cerrada correctamente y desglose guardado!", tipo: 'exito' });
    setCargando(false);
  };

  const cerrarModal = () => {
    const fueExito = modal?.tipo === 'exito';
    setModal(null);
    if (fueExito) {
      onCierreExitoso();
    }
  };

  return (
    <div className="bg-white p-8 rounded-3xl shadow-xl border-2 border-rose-100 relative">
      <h2 className="text-2xl font-black mb-2 text-rose-600">Cerrar Caja</h2>
      <p className="text-xs text-gray-500 mb-4 font-bold">
        Esperado en Sistema: <span className="text-indigo-900 font-black">Bs{totalEsperado.toFixed(2)}</span>
      </p>

      <input 
        type="number"
        step="0.01"
        className="w-full bg-gray-100 p-4 rounded-2xl mb-4 font-bold focus:outline-none focus:ring-2 focus:ring-rose-500"
        placeholder="Monto final en caja..."
        value={montoCierre}
        onChange={(e) => setMontoCierre(e.target.value)}
      />

      <button 
        onClick={handleCerrarCaja}
        disabled={cargando}
        className="w-full bg-rose-600 text-white py-4 rounded-2xl font-black hover:bg-rose-700 transition disabled:opacity-50 shadow-lg shadow-rose-100"
      >
        {cargando ? 'Procesando...' : 'Confirmar Cierre'}
      </button>

      {/* MODAL FLOTANTE */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl border border-gray-100 text-center transform transition-all scale-100">
            
            <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center text-3xl shadow-inner ${
              modal.tipo === 'error' ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'
            }`}>
              {modal.tipo === 'error' ? '⚠️' : '🎉'}
            </div>

            <h3 className={`text-xl font-black mb-2 ${
              modal.tipo === 'error' ? 'text-rose-600' : 'text-emerald-600'
            }`}>
              {modal.tipo === 'error' ? 'Atención' : '¡Éxito!'}
            </h3>

            <p className="text-gray-600 font-medium mb-6 text-sm leading-relaxed">
              {modal.texto}
            </p>

            <button 
              onClick={cerrarModal}
              className={`w-full py-3.5 rounded-2xl font-black text-white shadow-lg transition ${
                modal.tipo === 'error' 
                  ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-200' 
                  : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
              }`}
            >
              Aceptar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}