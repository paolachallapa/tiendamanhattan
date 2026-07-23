"use client";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function DirectorioCreditosPage() {
  const [creditos, setCreditos] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");
  const [busqueda, setBusqueda] = useState<string>("");
  const router = useRouter();

  const cargarCreditos = async () => {
    setCargando(true);
    try {
      let query = supabase
        .from("vw_creditos_detalle")
        .select("*")
        .order("fecha_inicio", { ascending: false });

      if (filtroEstado !== "todos") {
        query = query.eq("estado", filtroEstado);
      }

      const { data, error } = await query;
      if (error) throw error;
      setCreditos(data || []);
    } catch (error) {
      console.error("Error al cargar créditos:", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarCreditos();
  }, [filtroEstado]);

  const creditosFiltrados = creditos.filter((c) =>
    c.nombre_cliente.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Cabecera y Navegación */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Directorio de Créditos</h1>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">
            Control de créditos pendientes, abonados y pagados
          </p>
        </div>

        <button
          onClick={() => router.back()}
          className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all"
        >
          Volver
        </button>
      </div>

      {/* Filtros por Estado */}
      <div className="flex flex-col md:flex-row justify-between gap-4 items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex gap-2 bg-slate-100 p-1.5 rounded-2xl w-full md:w-auto overflow-x-auto">
          {["todos", "pendiente", "abonado", "pagado"].map((est) => (
            <button
              key={est}
              onClick={() => setFiltroEstado(est)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ${
                filtroEstado === est
                  ? "bg-white text-slate-900 shadow-md"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              {est}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Buscar cliente..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="w-full md:w-72 bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-sm font-bold text-slate-700 outline-none"
        />
      </div>

      {/* Tabla de Resultados */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        {cargando ? (
          <div className="p-12 text-center text-slate-400 font-bold uppercase text-xs">
            Cargando créditos...
          </div>
        ) : creditosFiltrados.length === 0 ? (
          <div className="p-12 text-center text-slate-400 font-bold uppercase text-xs">
            No se encontraron registros de créditos.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="p-4">Cliente</th>
                  <th className="p-4">Productos</th>
                  <th className="p-4">Total Crédito</th>
                  <th className="p-4">Abonado</th>
                  <th className="p-4">Saldo Pendiente</th>
                  <th className="p-4">Estado</th>
                  <th className="p-4">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-medium text-slate-600">
                {creditosFiltrados.map((item) => (
                  <tr key={item.credito_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 font-bold text-slate-800">{item.nombre_cliente}</td>
                    <td className="p-4 text-xs text-slate-500 max-w-xs truncate" title={item.productos_llevados}>
                      {item.productos_llevados || "Sin detalles"}
                    </td>
                    <td className="p-4 font-black text-slate-900">Bs. {item.total_credito}</td>
                    <td className="p-4 font-bold text-blue-600">Bs. {item.monto_abonado || 0}</td>
                    <td className="p-4 font-black text-amber-600">Bs. {item.saldo_pendiente}</td>
                    <td className="p-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          item.estado === "pagado"
                            ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                            : item.estado === "abonado"
                            ? "bg-blue-50 text-blue-600 border border-blue-200"
                            : "bg-amber-50 text-amber-600 border border-amber-200"
                        }`}
                      >
                        {item.estado}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-slate-400 font-bold">
                      {new Date(item.fecha_inicio).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}