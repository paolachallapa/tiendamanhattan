"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../../lib/supabase";
import {
  ArrowLeft,
  X,
  Trash2,
  Search,
  ShoppingBag,
  Banknote,
  QrCode,
} from "lucide-react";

export default function HistorialCompras() {
  const [compras, setCompras] = useState<any[]>([]);
  const [compraSeleccionada, setCompraSeleccionada] = useState<any>(null);
  const [detalles, setDetalles] = useState<any[]>([]);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [esAdmin, setEsAdmin] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    fetchCompras();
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

  const fetchCompras = async () => {
    const { data, error } = await supabase
      .from("compras")
      .select(
        `
        id,
        fecha,
        total,
        monto_efectivo,
        monto_qr,
        proveedor_id,
        proveedores ( nombre ),
        usuarios ( nombre )
      `
      )
      .order("fecha", { ascending: false });

    if (error) {
      console.error("Error al cargar compras:", error);
    } else {
      setCompras(data || []);
    }
  };

  const abrirDetalle = async (compra: any) => {
    setCompraSeleccionada(compra);
    setDetalles([]);
    setCargandoDetalle(true);

    const { data } = await supabase
      .from("detalle_compras")
      .select(
        `
        cantidad,
        costo_unitario,
        productos ( nombre )
      `
      )
      .eq("compra_id", compra.id);

    setDetalles(data || []);
    setCargandoDetalle(false);
  };

  const eliminarCompra = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();

    if (
      !confirm(
        "¿Estás seguro de que deseas eliminar esta compra? Esta acción no se puede deshacer."
      )
    ) {
      return;
    }

    const { error } = await supabase.from("compras").delete().eq("id", id);

    if (error) {
      console.error("Error al eliminar la compra:", error);
      alert("Hubo un error al eliminar la compra: " + error.message);
    } else {
      setCompras((prev) => prev.filter((c) => c.id !== id));
      if (compraSeleccionada?.id === id) {
        setCompraSeleccionada(null);
      }
    }
  };

  const comprasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return compras;
    return compras.filter((c) => {
      const proveedor = (c.proveedores?.nombre || c.proveedor_id || "")
        .toString()
        .toLowerCase();
      const usuario = (c.usuarios?.nombre || "").toLowerCase();
      const idStr = String(c.id || "").toLowerCase();
      const fechaStr = new Date(c.fecha).toLocaleDateString("es-BO").toLowerCase();
      return (
        proveedor.includes(q) ||
        usuario.includes(q) ||
        idStr.includes(q) ||
        fechaStr.includes(q)
      );
    });
  }, [compras, busqueda]);

  const resumen = useMemo(() => {
    return comprasFiltradas.reduce(
      (acc, c) => {
        acc.total += Number(c.total || 0);
        acc.efectivo += Number(c.monto_efectivo || 0);
        acc.qr += Number(c.monto_qr || 0);
        return acc;
      },
      { total: 0, efectivo: 0, qr: 0 }
    );
  }, [comprasFiltradas]);

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ENCABEZADO */}
        <header className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <a
              href="/compras"
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-2xl text-xs font-black inline-flex items-center gap-1.5 transition shrink-0"
            >
              <ArrowLeft size={15} />
              Volver a Compras
            </a>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900">
                Historial de Compras
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Haz clic en cualquier compra para revisar los productos y costos.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-4 py-2 rounded-2xl self-start md:self-auto">
            <ShoppingBag size={15} />
            <span>{comprasFiltradas.length} compras</span>
          </div>
        </header>

        {/* RESUMEN */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
            <p className="text-[11px] font-black uppercase text-emerald-700">
              Total Comprado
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

        {/* BUSCADOR Y TABLA CON SCROLL */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-5">
          <div className="relative">
            <Search
              size={18}
              className="text-slate-400 absolute left-4 top-1/2 -translate-y-1/2"
            />
            <input
              type="text"
              placeholder="Buscar por proveedor, usuario, ID o fecha..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
            />
          </div>

          <div className="max-h-[480px] overflow-auto rounded-2xl border border-slate-200/80">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200/80 text-[11px] font-black uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">Fecha y Hora</th>
                  <th className="px-5 py-4">Proveedor</th>
                  <th className="px-5 py-4">Usuario</th>
                  <th className="px-5 py-4">ID</th>
                  <th className="px-6 py-4 text-right">Total</th>
                  {esAdmin && <th className="px-6 py-4 text-center">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm bg-white">
                {comprasFiltradas.length === 0 ? (
                  <tr>
                    <td
                      colSpan={esAdmin ? 6 : 5}
                      className="px-6 py-12 text-center text-sm font-bold text-slate-400"
                    >
                      No hay compras registradas para mostrar.
                    </td>
                  </tr>
                ) : (
                  comprasFiltradas.map((c) => {
                    const fechaObj = new Date(c.fecha);
                    const nombreProveedor =
                      c.proveedores?.nombre ||
                      (c.proveedor_id ? `Proveedor #${c.proveedor_id}` : "N/A");

                    return (
                      <tr
                        key={c.id}
                        onClick={() => abrirDetalle(c)}
                        className="hover:bg-emerald-50/50 cursor-pointer transition"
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
                          {nombreProveedor}
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-600 whitespace-nowrap">
                          {c.usuarios?.nombre || "Sin usuario"}
                        </td>

                        <td className="px-5 py-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                          #{c.id}
                        </td>

                        <td className="px-6 py-4 font-black text-emerald-700 text-right text-base whitespace-nowrap">
                          Bs {Number(c.total || 0).toFixed(2)}
                        </td>

                        {esAdmin && (
                          <td className="px-6 py-4 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => eliminarCompra(e, c.id)}
                              className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition cursor-pointer"
                              title="Eliminar compra"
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
        {compraSeleccionada && (
          <div
            onClick={() => setCompraSeleccionada(null)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white p-6 sm:p-8 rounded-3xl w-full max-w-md shadow-2xl border border-slate-200/80 space-y-5"
            >
              <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                    Detalle de Compra
                  </span>
                  <h2 className="font-black text-xl text-slate-900 mt-2">
                    Compra #{compraSeleccionada.id}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Proveedor:{" "}
                    {compraSeleccionada.proveedores?.nombre ||
                      compraSeleccionada.proveedor_id ||
                      "N/A"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setCompraSeleccionada(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {cargandoDetalle ? (
                  <p className="text-center text-xs font-bold text-slate-400 py-6">
                    Cargando detalle...
                  </p>
                ) : detalles.length === 0 ? (
                  <p className="text-center text-xs font-bold text-slate-400 py-6">
                    Sin detalle de artículos registrado.
                  </p>
                ) : (
                  detalles.map((d, i) => {
                    const cant = Number(d.cantidad || 0);
                    const costo = Number(d.costo_unitario || 0);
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
                            {cant} × Bs {costo.toFixed(2)}
                          </p>
                        </div>
                        <span className="font-black text-sm text-emerald-700">
                          Bs {(cant * costo).toFixed(2)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-2">
                {(compraSeleccionada.monto_efectivo !== undefined ||
                  compraSeleccionada.monto_qr !== undefined) && (
                  <>
                    <div className="flex justify-between text-xs font-bold text-slate-500">
                      <span>Efectivo:</span>
                      <span>
                        Bs{" "}
                        {Number(compraSeleccionada.monto_efectivo || 0).toFixed(
                          2
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs font-bold text-indigo-700">
                      <span>QR:</span>
                      <span>
                        Bs {Number(compraSeleccionada.monto_qr || 0).toFixed(2)}
                      </span>
                    </div>
                  </>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between">
                  <span className="text-xs font-black uppercase text-slate-400">
                    Total Compra
                  </span>
                  <span className="text-3xl font-black text-emerald-600">
                    Bs {Number(compraSeleccionada.total || 0).toFixed(2)}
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