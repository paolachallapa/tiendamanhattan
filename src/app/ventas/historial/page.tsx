"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../../lib/supabase";
import {
  ArrowLeft,
  X,
  Trash2,
  Search,
  Receipt,
  Banknote,
  QrCode,
} from "lucide-react";

export default function HistorialVentas() {
  const [ventas, setVentas] = useState<any[]>([]);
  const [ventaSeleccionada, setVentaSeleccionada] = useState<any>(null);
  const [detalles, setDetalles] = useState<any[]>([]);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [esAdmin, setEsAdmin] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    fetchVentas();
    verificarRolAdmin();
  }, []);

  const verificarRolAdmin = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: userData, error } = await supabase
      .from("usuarios")
      .select("rol")
      .eq("id", user.id)
      .single();

    if (!error && userData && userData.rol === "admin") {
      setEsAdmin(true);
    }
  };

  const fetchVentas = async () => {
    const { data, error } = await supabase
      .from("ventas")
      .select("id, fecha, total, monto_efectivo, monto_qr, usuario_id, usuarios ( nombre )")
      .order("fecha", { ascending: false });

    if (error) {
      console.error("Error al cargar ventas:", error);
    } else {
      setVentas(data || []);
    }
  };

  const abrirDetalle = async (venta: any) => {
    setVentaSeleccionada(venta);
    setDetalles([]);
    setCargandoDetalle(true);

    const { data } = await supabase
      .from("detalle_ventas")
      .select(
        `
        cantidad,
        precio_unitario,
        productos ( nombre )
      `
      )
      .eq("venta_id", venta.id);

    setDetalles(data || []);
    setCargandoDetalle(false);
  };

  const eliminarVenta = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();

    if (
      !confirm(
        "¿Estás seguro de que deseas eliminar esta venta? Esta acción no se puede deshacer."
      )
    ) {
      return;
    }

    const { error } = await supabase.from("ventas").delete().eq("id", id);

    if (error) {
      console.error("Error al eliminar la venta:", error);
      alert("Hubo un error al eliminar la venta: " + error.message);
    } else {
      setVentas((prev) => prev.filter((v) => v.id !== id));
      if (ventaSeleccionada?.id === id) {
        setVentaSeleccionada(null);
      }
    }
  };

  const ventasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return ventas;
    return ventas.filter((v) => {
      const encargado = (v.usuarios?.nombre || "").toLowerCase();
      const idStr = String(v.id || "").toLowerCase();
      const fechaStr = new Date(v.fecha).toLocaleDateString("es-BO").toLowerCase();
      return encargado.includes(q) || idStr.includes(q) || fechaStr.includes(q);
    });
  }, [ventas, busqueda]);

  const resumen = useMemo(() => {
    return ventasFiltradas.reduce(
      (acc, v) => {
        acc.total += Number(v.total || 0);
        acc.efectivo += Number(v.monto_efectivo || 0);
        acc.qr += Number(v.monto_qr || 0);
        return acc;
      },
      { total: 0, efectivo: 0, qr: 0 }
    );
  }, [ventasFiltradas]);

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ENCABEZADO */}
        <header className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <a
              href="/ventas"
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-2xl text-xs font-black inline-flex items-center gap-1.5 transition shrink-0"
            >
              <ArrowLeft size={15} />
              Volver a Ventas
            </a>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900">
                Historial de Ventas
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Haz clic en cualquier fila para inspeccionar el detalle de productos.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-4 py-2 rounded-2xl self-start md:self-auto">
            <Receipt size={15} />
            <span>{ventasFiltradas.length} operaciones</span>
          </div>
        </header>

        {/* RESUMEN */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
            <p className="text-[11px] font-black uppercase text-emerald-700">
              Total Vendido
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              Bs {resumen.total.toFixed(2)}
            </p>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
            <p className="text-[11px] font-black uppercase text-slate-500 flex items-center gap-1">
              <Banknote size={14} className="text-emerald-600" />
              Efectivo
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              Bs {resumen.efectivo.toFixed(2)}
            </p>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
            <p className="text-[11px] font-black uppercase text-indigo-700 flex items-center gap-1">
              <QrCode size={14} className="text-indigo-600" />
              Pago QR
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              Bs {resumen.qr.toFixed(2)}
            </p>
          </div>
        </section>

        {/* BUSCADOR Y TABLA */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-5">
          <div className="relative">
            <Search
              size={18}
              className="text-slate-400 absolute left-4 top-1/2 -translate-y-1/2"
            />
            <input
              type="text"
              placeholder="Buscar por encargado, ID de venta o fecha..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition"
            />
          </div>

          <div className="max-h-[480px] overflow-auto rounded-2xl border border-slate-200/80">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200/80 text-[11px] font-black uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">Fecha y Hora</th>
                  <th className="px-5 py-4">Encargado</th>
                  <th className="px-5 py-4">ID</th>
                  <th className="px-5 py-4 text-right">Efectivo</th>
                  <th className="px-5 py-4 text-right">QR</th>
                  <th className="px-6 py-4 text-right">Total</th>
                  {esAdmin && <th className="px-6 py-4 text-center">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm bg-white">
                {ventasFiltradas.length === 0 ? (
                  <tr>
                    <td
                      colSpan={esAdmin ? 7 : 6}
                      className="px-6 py-12 text-center text-sm font-bold text-slate-400"
                    >
                      No hay ventas registradas para mostrar.
                    </td>
                  </tr>
                ) : (
                  ventasFiltradas.map((v) => {
                    const fechaObj = new Date(v.fecha);
                    return (
                      <tr
                        key={v.id}
                        onClick={() => abrirDetalle(v)}
                        className="hover:bg-indigo-50/50 cursor-pointer transition"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="font-bold text-slate-900">
                            {fechaObj.toLocaleDateString("es-BO")}
                          </p>
                          <p className="text-xs text-slate-400">
                            {fechaObj.toLocaleTimeString("es-BO", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </td>

                        <td className="px-5 py-4 font-bold text-slate-800 whitespace-nowrap">
                          {v.usuarios?.nombre || "N/A"}
                        </td>

                        <td className="px-5 py-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                          #{v.id}
                        </td>

                        <td className="px-5 py-4 font-bold text-slate-700 text-right whitespace-nowrap">
                          Bs {Number(v.monto_efectivo || 0).toFixed(2)}
                        </td>

                        <td className="px-5 py-4 font-bold text-indigo-700 text-right whitespace-nowrap">
                          Bs {Number(v.monto_qr || 0).toFixed(2)}
                        </td>

                        <td className="px-6 py-4 font-black text-emerald-700 text-right text-base whitespace-nowrap">
                          Bs {Number(v.total).toFixed(2)}
                        </td>

                        {esAdmin && (
                          <td className="px-6 py-4 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => eliminarVenta(e, v.id)}
                              className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition cursor-pointer"
                              title="Eliminar venta"
                            >
                              <Trash2 size={17} />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* MODAL DE DETALLE */}
        {ventaSeleccionada && (
          <div
            onClick={() => setVentaSeleccionada(null)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white p-6 sm:p-8 rounded-3xl w-full max-w-md shadow-2xl border border-slate-200/80 space-y-5"
            >
              <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
                    Comprobante de Venta
                  </span>
                  <h2 className="font-black text-xl text-slate-900 mt-2">
                    Detalle Venta #{ventaSeleccionada.id}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Encargado: {ventaSeleccionada.usuarios?.nombre || "N/A"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setVentaSeleccionada(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {cargandoDetalle ? (
                  <p className="text-center text-xs font-bold text-slate-400 py-6">
                    Cargando productos...
                  </p>
                ) : detalles.length === 0 ? (
                  <p className="text-center text-xs font-bold text-slate-400 py-6">
                    Sin detalle de artículos registrado.
                  </p>
                ) : (
                  detalles.map((d, i) => {
                    const cant = Number(d.cantidad || 0);
                    const unit = Number(d.precio_unitario || 0);
                    return (
                      <div
                        key={i}
                        className="flex justify-between items-center py-2.5 px-3 rounded-2xl bg-slate-50 border border-slate-200/60"
                      >
                        <div>
                          <p className="font-bold text-sm text-slate-900">
                            {d.productos?.nombre || "Producto"}
                          </p>
                          <p className="text-xs text-slate-500 font-semibold">
                            {cant} × Bs {unit.toFixed(2)}
                          </p>
                        </div>
                        <span className="font-black text-sm text-indigo-700">
                          Bs {(cant * unit).toFixed(2)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-2">
                <div className="flex justify-between text-xs font-bold text-slate-500">
                  <span>Efectivo:</span>
                  <span>
                    Bs {Number(ventaSeleccionada.monto_efectivo || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-xs font-bold text-indigo-700">
                  <span>QR:</span>
                  <span>
                    Bs {Number(ventaSeleccionada.monto_qr || 0).toFixed(2)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between">
                  <span className="text-xs font-black uppercase text-slate-400">
                    Total Pagado
                  </span>
                  <span className="text-3xl font-black text-emerald-600">
                    Bs {Number(ventaSeleccionada.total).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}