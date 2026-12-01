"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { PackagePlus, Save, X } from "lucide-react";

export default function ProductoForm({
  formData,
  setFormData,
  editando,
  loading,
  onSubmit,
  onCancel,
}: any) {
  const [proveedores, setProveedores] = useState<any[]>([]);
  const categorias = ["bebidas", "snacks", "helados", "otros"];

  useEffect(() => {
    const fetchProveedores = async () => {
      const { data } = await supabase
        .from("proveedores")
        .select("id, nombre")
        .order("nombre", { ascending: true });
      if (data) setProveedores(data);
    };
    fetchProveedores();
  }, []);

  const inputClass =
    "w-full bg-slate-50 border border-slate-200/90 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition";

  const labelClass =
    "block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5";

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3 pb-5 mb-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <PackagePlus size={20} />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {editando ? "Editar Producto" : "Nuevo Producto"}
            </h2>
            <p className="text-xs text-slate-500">
              {editando
                ? `Modificando registro #${editando.id}`
                : "Completa los datos y existencias del artículo"}
            </p>
          </div>
        </div>

        {editando && (
          <span className="text-[11px] font-black uppercase px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200/70">
            Modo Edición
          </span>
        )}
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Nombre</label>
            <input
              className={inputClass}
              placeholder="Ej. Coca-Cola 500ml"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              required
            />
          </div>

          <div>
            <label className={labelClass}>Categoría</label>
            <select
              className={`${inputClass} capitalize`}
              value={formData.categoria}
              onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
              required
            >
              <option value="">Selecciona una categoría</option>
              {categorias.map((cat) => (
                <option key={cat} value={cat} className="capitalize">
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass}>Proveedor</label>
          <select
            className={inputClass}
            value={formData.proveedor_id || ""}
            onChange={(e) => setFormData({ ...formData, proveedor_id: e.target.value })}
            required
          >
            <option value="">Selecciona un proveedor</option>
            {proveedores.map((prov) => (
              <option key={prov.id} value={prov.id}>
                {prov.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div>
            <label className={labelClass}>P. Compra (Bs)</label>
            <input
              type="number"
              step="0.01"
              className={inputClass}
              placeholder="0.00"
              value={formData.precio_compra}
              onChange={(e) => setFormData({ ...formData, precio_compra: e.target.value })}
            />
          </div>

          <div>
            <label className={labelClass}>P. Venta (Bs)</label>
            <input
              type="number"
              step="0.01"
              className={inputClass}
              placeholder="0.00"
              value={formData.precio_venta}
              onChange={(e) => setFormData({ ...formData, precio_venta: e.target.value })}
            />
          </div>

          <div>
            <label className={labelClass}>Stock Actual</label>
            <input
              type="number"
              className={inputClass}
              placeholder="0"
              value={formData.stock_actual}
              onChange={(e) => setFormData({ ...formData, stock_actual: e.target.value })}
            />
          </div>

          <div>
            <label className={labelClass}>Stock Mínimo</label>
            <input
              type="number"
              className={inputClass}
              placeholder="5"
              value={formData.stock_minimo}
              onChange={(e) => setFormData({ ...formData, stock_minimo: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Descripción</label>
          <textarea
            className={`${inputClass} resize-none h-24`}
            placeholder="Notas, presentación o detalles adicionales..."
            value={formData.descripcion}
            onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            disabled={loading}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black py-3.5 px-5 rounded-2xl text-sm inline-flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
          >
            <Save size={17} />
            {loading
              ? "Procesando..."
              : editando
              ? "Guardar Cambios"
              : "Crear Producto"}
          </button>

          {editando && (
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black rounded-2xl text-sm inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <X size={17} />
              Cancelar
            </button>
          )}
        </div>
      </form>
    </div>
  );
}