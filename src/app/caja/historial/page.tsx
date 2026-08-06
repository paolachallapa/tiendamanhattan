"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

export default function HistorialCajaPage() {
  const [historial, setHistorial] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cargarHistorial();
  }, []);

  const cargarHistorial = async () => {
    setLoading(true);
    // Hacemos la consulta trayendo la caja y el nombre del usuario relacionado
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

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <header className="flex justify-between items-center">
        <a
          href="/dashboard"
          className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100 hover:bg-gray-50 transition"
        >
          ← Volver a Caja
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
                  <th className="p-6 text-right">Monto Efectivo</th>
                  <th className="p-6 text-right">Monto Qr</th>
                  <th className="p-6 text-right">Monto Final</th>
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
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}