"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "../../lib/supabase";
import ProductoForm from "./ProductoForm";
import InventarioTable from "./InventarioTable";
import ProveedorManager from "./ProveedorManager";
import {
  Search,
  Package,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  List,
  PlusCircle,
  Truck,
} from "lucide-react";

type FiltroStock = "todos" | "bajo" | "agotado";
type VistaInventario = "lista" | "producto" | "proveedor";

export default function InventarioPage() {
  const [productos, setProductos] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtroStock, setFiltroStock] = useState<FiltroStock>("todos");
  const [vistaActiva, setVistaActiva] = useState<VistaInventario>("lista");
  const [refreshProveedoresKey, setRefreshProveedoresKey] = useState(0);

  const [formData, setFormData] = useState({
    nombre: "",
    descripcion: "",
    precio_compra: "",
    precio_venta: "",
    stock_actual: "",
    stock_minimo: "",
    categoria: "",
    proveedor_id: "",
  });

  const [editando, setEditando] = useState<any | null>(null);

  const fetchProductos = useCallback(async () => {
    const { data } = await supabase
      .from("productos")
      .select("*, proveedores(nombre)")
      .order("nombre", { ascending: true });
    if (data) setProductos(data);
  }, []);

  useEffect(() => {
    fetchProductos();
  }, [fetchProductos]);

  const stats = useMemo(() => {
    const total = productos.length;
    const agotados = productos.filter((p) => Number(p.stock_actual ?? 0) <= 0).length;
    const bajoMinimo = productos.filter((p) => {
      const stock = Number(p.stock_actual ?? 0);
      const min = Number(p.stock_minimo ?? 5);
      return stock > 0 && stock <= min;
    }).length;

    return { total, agotados, bajoMinimo };
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    return productos.filter((p) => {
      const coincideTexto =
        p.nombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
        (p.categoria && p.categoria.toLowerCase().includes(busqueda.toLowerCase())) ||
        (p.proveedores?.nombre &&
          p.proveedores.nombre.toLowerCase().includes(busqueda.toLowerCase()));

      if (!coincideTexto) return false;

      const stock = Number(p.stock_actual ?? 0);
      const min = Number(p.stock_minimo ?? 5);

      if (filtroStock === "agotado") return stock <= 0;
      if (filtroStock === "bajo") return stock > 0 && stock <= min;
      return true;
    });
  }, [productos, busqueda, filtroStock]);

  const limpiarFormularioProducto = () => {
    setEditando(null);
    setFormData({
      nombre: "",
      descripcion: "",
      precio_compra: "",
      precio_venta: "",
      stock_actual: "",
      stock_minimo: "",
      categoria: "",
      proveedor_id: "",
    });
  };

  const handleUpsert = async (e: React.FormEvent) => {
    e.preventDefault();

    if (Number(formData.precio_compra) < 0 || Number(formData.precio_venta) < 0) {
      alert("Los precios no pueden ser negativos");
      return;
    }

    setLoading(true);

    const datosAEnviar = {
      nombre: formData.nombre,
      descripcion: formData.descripcion,
      precio_compra: formData.precio_compra === "" ? 0 : Number(formData.precio_compra),
      precio_venta: formData.precio_venta === "" ? 0 : Number(formData.precio_venta),
      stock_actual: formData.stock_actual === "" ? 0 : Number(formData.stock_actual),
      stock_minimo: formData.stock_minimo === "" ? 0 : Number(formData.stock_minimo),
      categoria: formData.categoria,
      proveedor_id: formData.proveedor_id || null,
    };

    if (editando) {
      const { error } = await supabase
        .from("productos")
        .update(datosAEnviar)
        .eq("id", editando.id);
      if (error) {
        console.error("Error al actualizar:", error.message);
        alert("Error al actualizar el producto: " + error.message);
        setLoading(false);
        return;
      }
      setMensaje("Producto actualizado correctamente");
    } else {
      const { error } = await supabase.from("productos").insert([datosAEnviar]);
      if (error) {
        console.error("Error al registrar:", error.message);
        alert("Error al registrar el producto: " + error.message);
        setLoading(false);
        return;
      }
      setMensaje("Producto registrado exitosamente");
    }

    setLoading(false);
    limpiarFormularioProducto();
    await fetchProductos();
    setVistaActiva("lista");

    setTimeout(() => setMensaje(""), 3000);
  };

  const updateStock = async (p: any, delta: number) => {
    const nuevoStock = Number(p.stock_actual) + delta;
    if (nuevoStock < 0) return;

    await supabase.from("productos").update({ stock_actual: nuevoStock }).eq("id", p.id);
    fetchProductos();
  };

  const eliminar = async (id: number) => {
    if (confirm("¿Estás seguro de eliminar este producto?")) {
      await supabase.from("productos").delete().eq("id", id);
      fetchProductos();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ENCABEZADO + SELECTOR PRINCIPAL DE VISTA */}
        <header className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
                Catálogo y Existencias
              </span>
              <h1 className="text-3xl font-black text-slate-900 mt-2">
                Gestión de Inventario
              </h1>
              <p className="text-sm text-slate-500 mt-0.5">
                Consulta existencias o cambia entre el formulario de producto y proveedores.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="bg-slate-50 border border-slate-200/70 rounded-2xl px-4 py-3 text-center">
                <p className="text-[10px] font-black uppercase text-slate-400">Productos</p>
                <p className="text-xl font-black text-slate-900 mt-0.5 flex items-center justify-center gap-1">
                  <Package size={16} className="text-indigo-600" />
                  {stats.total}
                </p>
              </div>
              <div className="bg-amber-50/70 border border-amber-200/70 rounded-2xl px-4 py-3 text-center">
                <p className="text-[10px] font-black uppercase text-amber-700">Stock Bajo</p>
                <p className="text-xl font-black text-amber-800 mt-0.5 flex items-center justify-center gap-1">
                  <AlertTriangle size={16} className="text-amber-600" />
                  {stats.bajoMinimo}
                </p>
              </div>
              <div className="bg-rose-50/70 border border-rose-200/70 rounded-2xl px-4 py-3 text-center">
                <p className="text-[10px] font-black uppercase text-rose-700">Agotados</p>
                <p className="text-xl font-black text-rose-800 mt-0.5 flex items-center justify-center gap-1">
                  <XCircle size={16} className="text-rose-600" />
                  {stats.agotados}
                </p>
              </div>
            </div>
          </div>

          {/* SELECTOR DE 3 VISTAS: LISTA | NUEVO PRODUCTO | PROVEEDORES */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="bg-slate-100 p-1.5 rounded-2xl inline-flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setVistaActiva("lista")}
                className={`px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 transition cursor-pointer ${
                  vistaActiva === "lista"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <List size={16} />
                Lista de Productos
              </button>

              <button
                type="button"
                onClick={() => {
                  if (vistaActiva !== "producto") limpiarFormularioProducto();
                  setVistaActiva("producto");
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 transition cursor-pointer ${
                  vistaActiva === "producto"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <PlusCircle size={16} />
                {editando ? "Editar Producto" : "Nuevo Producto"}
              </button>

              <button
                type="button"
                onClick={() => setVistaActiva("proveedor")}
                className={`px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 transition cursor-pointer ${
                  vistaActiva === "proveedor"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Truck size={16} />
                Proveedores
              </button>
            </div>

            {vistaActiva !== "lista" && (
              <button
                type="button"
                onClick={() => {
                  limpiarFormularioProducto();
                  setVistaActiva("lista");
                }}
                className="text-xs font-black text-slate-600 hover:text-slate-900 px-3 py-2 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              >
                ← Volver a la lista
              </button>
            )}
          </div>
        </header>

        {/* NOTIFICACIÓN */}
        {mensaje && (
          <div className="bg-emerald-600 text-white px-5 py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm">
            <CheckCircle2 size={18} />
            <span>{mensaje}</span>
          </div>
        )}

        {/* CONTENIDO SEGÚN SELECTOR */}
        {vistaActiva === "lista" && (
          <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="text-slate-400 absolute left-4 top-1/2 -translate-y-1/2"
                />
                <input
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 outline-none transition"
                  placeholder="Buscar por nombre, categoría o proveedor..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>

              <div className="bg-slate-100 p-1 rounded-2xl flex items-center gap-1 shrink-0">
                {(
                  [
                    { id: "todos", label: "Todos" },
                    { id: "bajo", label: "Stock Bajo" },
                    { id: "agotado", label: "Agotados" },
                  ] as { id: FiltroStock; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFiltroStock(tab.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                      filtroStock === tab.id
                        ? "bg-white text-indigo-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <InventarioTable
              productos={productosFiltrados}
              onEdit={(p: any) => {
                setEditando(p);
                setFormData({
                  nombre: p.nombre ?? "",
                  descripcion: p.descripcion ?? "",
                  precio_compra: p.precio_compra ?? "",
                  precio_venta: p.precio_venta ?? "",
                  stock_actual: p.stock_actual ?? "",
                  stock_minimo: p.stock_minimo ?? "",
                  categoria: p.categoria ?? "",
                  proveedor_id: p.proveedor_id ?? "",
                });
                setVistaActiva("producto");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onDelete={eliminar}
              onUpdateStock={updateStock}
            />
          </section>
        )}

        {vistaActiva === "producto" && (
          <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200/80 shadow-sm p-1">
            <ProductoForm
              key={refreshProveedoresKey}
              formData={formData}
              setFormData={setFormData}
              editando={editando}
              loading={loading}
              onSubmit={handleUpsert}
              onCancel={() => {
                limpiarFormularioProducto();
                setVistaActiva("lista");
              }}
            />
          </div>
        )}

        {vistaActiva === "proveedor" && (
          <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200/80 shadow-sm p-1">
            <ProveedorManager
              onCreated={() => setRefreshProveedoresKey((prev) => prev + 1)}
            />
          </div>
        )}
      </div>
    </div>
  );
}