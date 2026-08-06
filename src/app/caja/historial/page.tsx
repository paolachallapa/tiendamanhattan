"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

export default function HistorialCajaPage() {
  const [historial, setHistorial] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Estados para manejar el Modal de Detalles
  const [cajaSeleccionada, setCajaSeleccionada] = useState<any | null>(null);
  const [detallesCategorias, setDetallesCategorias] = useState<any[]>([]);
  const [loadingDetalles, setLoadingDetalles] = useState(false);

  useEffect(() => {
    cargarHistorial();
  }, []);

  const cargarHistorial = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("caja")
      .select(`
        *,
        usuarios ( nombre )
      `)
      .order("fecha_apertura", { ascending: false });

    if (error) {
      console.error("Error al cargar historial:", error.message);
    } else {
      setHistorial(data || []);
    }
    setLoading(false);
  };

  // Función para abrir el modal y consultar las categorías de esa caja específica
  const verDetalles = async (caja: any) => {
    setCajaSeleccionada(caja);
    setLoadingDetalles(true);

    const { data, error } = await supabase
      .from("caja_categorias_cierre")
      .select("*")
      .eq("caja_id", caja.id);

    if (error) {
      console.error("Error al cargar detalles de categorías:", error.message);
      setDetallesCategorias([]);
    } else {
      setDetallesCategorias(data || []);
    }
    setLoadingDetalles(false);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <header className="flex justify-between items-center">
        <a
          href="/dashboard"
          className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100 hover:bg-gray-50 transition"
        >
          ← Volver 
        </a>
        <h1 className="text-3xl font-black text-gray-800">Historial de Aperturas y Cierres</h1>
        <div></div>
      </header>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-400 font-bold">Cargando historial...</div>
        ) : historial.length === 0 ? (
          <div className="p-12 text-center text-gray-400 font-bold">No hay registros de caja aún.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-xs font-black text-gray-400 uppercase tracking-wider">
                  <th className="p-6">Responsable</th>
                  <th className="p-6">Estado</th>
                  <th className="p-6">Apertura</th>
                  <th className="p-6">Cierre</th>
                  <th className="p-6 text-right">Monto Inicial</th>
                  <th className="p-6 text-right">Monto QR</th>
                  <th className="p-6 text-right">Monto Efectivo</th>
                  <th className="p-6 text-right">Monto Final</th>
                  <th className="p-6 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                {historial.map((c) => {
                  const nombreResponsable = (c.usuarios as any)?.nombre || "Desconocido";
                  const fechaApertura = c.fecha_apertura ? new Date(c.fecha_apertura).toLocaleString() : "-";
                  const fechaCierre = c.fecha_cierre ? new Date(c.fecha_cierre).toLocaleString() : "En curso";

                  return (
                    <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-6 font-bold text-gray-800 capitalize">{nombreResponsable}</td>
                      <td className="p-6">
                        <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                          c.estado === 'abierta' 
                            ? 'bg-emerald-100 text-emerald-700' 
                            : 'bg-rose-100 text-rose-700'
                        }`}>
                          {c.estado}
                        </span>
                      </td>
                      <td className="p-6 text-xs text-gray-500">{fechaApertura}</td>
                      <td className="p-6 text-xs text-gray-500">{fechaCierre}</td>
                      <td className="p-6 text-right font-black text-gray-800">
                        Bs{(c.monto_apertura || 0).toFixed(2)}
                      </td>
                      <td className="p-6 text-right font-black text-gray-800">
                        Bs{(c.total_qr || 0).toFixed(2)}
                      </td>
                      <td className="p-6 text-right font-black text-gray-800">
                        Bs{(c.total_efectivo || 0).toFixed(2)}
                      </td>
                      <td className="p-6 text-right font-black text-indigo-900">
                        {c.monto_cierre !== null ? `Bs${c.monto_cierre.toFixed(2)}` : "-"}
                      </td>
                      <td className="p-6 text-center">
                        <button
                          onClick={() => verDetalles(c)}
                          className="bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-bold px-4 py-2 rounded-xl text-xs transition"
                        >
                          Ver Detalles
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL DE DETALLES */}
      {cajaSeleccionada && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 space-y-6 shadow-2xl border border-gray-100">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black text-gray-800">Detalles del Cierre de Caja</h3>
                <p className="text-xs text-gray-400 font-bold">ID: {cajaSeleccionada.id}</p>
              </div>
              <button
                onClick={() => setCajaSeleccionada(null)}
                className="bg-gray-100 hover:bg-gray-200 text-gray-600 font-black px-4 py-2 rounded-xl text-sm transition"
              >
                ✕ Cerrar
              </button>
            </div>

            <div className="bg-gray-50 p-4 rounded-2xl grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400 font-bold block text-xs">Apertura</span>
                <span className="font-bold text-gray-700">{new Date(cajaSeleccionada.fecha_apertura).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-gray-400 font-bold block text-xs">Cierre</span>
                <span className="font-bold text-gray-700">{cajaSeleccionada.fecha_cierre ? new Date(cajaSeleccionada.fecha_cierre).toLocaleString() : "En curso"}</span>
              </div>
            </div>

            <div>
              <h4 className="font-black text-gray-800 mb-3 text-sm uppercase tracking-wider">Desglose por Categoría</h4>
              {loadingDetalles ? (
                <div className="py-8 text-center text-gray-400 font-bold">Cargando categorías...</div>
              ) : detallesCategorias.length === 0 ? (
                <div className="py-8 text-center text-gray-400 font-medium bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                  No hay registros de categorías para este cierre de caja.
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
                  {detallesCategorias.map((cat, idx) => (
                    <div key={idx} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-black text-indigo-600 uppercase text-xs tracking-wider">{cat.categoria}</span>
                        <span className="font-black text-blue-900 text-sm">Total: Bs{(cat.total || 0).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm text-gray-700 font-black border-t border-gray-200/60 pt-2">
                        <span>Efectivo: <strong className="text-green-700">Bs{(cat.efectivo || 0).toFixed(2)}</strong></span>
                        <span>QR: <strong className="text-orange-700">Bs{(cat.qr || 0).toFixed(2)}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100">
              <button
                onClick={() => setCajaSeleccionada(null)}
                className="bg-gray-900 text-white font-bold px-6 py-3 rounded-2xl text-sm hover:bg-gray-800 transition"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}