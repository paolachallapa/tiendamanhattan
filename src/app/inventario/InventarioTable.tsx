"use client";

import { Edit2, Trash2, Plus, Minus, AlertCircle, PackageOpen } from "lucide-react";

export default function InventarioTable({
  productos,
  onEdit,
  onDelete,
  onUpdateStock,
}: any) {
  if (!productos || productos.length === 0) {
    return (
      <div className="py-14 px-6 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
        <PackageOpen size={32} className="mx-auto text-slate-300 mb-2" />
        <p className="text-sm font-bold text-slate-600">
          No se encontraron productos con este filtro
        </p>
        <p className="text-xs text-slate-400 mt-1">
          Prueba limpiando el buscador o cambiando el estado de stock.
        </p>
      </div>
    );
  }

  return (
    <div className="max-h-[540px] overflow-auto rounded-2xl border border-slate-200/80">
      <table className="w-full text-left border-collapse">
        <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200/80 text-[11px] font-black uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-6 py-4">Producto</th>
            <th className="px-5 py-4">Categoría</th>
            <th className="px-5 py-4">Proveedor</th>
            <th className="px-5 py-4 text-right">Precios (C / V)</th>
            <th className="px-5 py-4">Stock</th>
            <th className="px-6 py-4 text-center">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm bg-white">
          {productos.map((p: any) => {
            const stockActual = Number(p.stock_actual ?? 0);
            const stockMinimo = Number(p.stock_minimo ?? 5);
            const esCritico = stockActual <= stockMinimo;

            return (
              <tr key={p.id} className="hover:bg-slate-50/70 transition">
                <td className="px-6 py-4">
                  <p className="font-bold text-slate-900">{p.nombre}</p>
                  {p.descripcion && (
                    <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                      {p.descripcion}
                    </p>
                  )}
                </td>

                <td className="px-5 py-4">
                  <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold capitalize">
                    {p.categoria || "General"}
                  </span>
                </td>

                <td className="px-5 py-4 text-xs font-semibold text-slate-600">
                  {p.proveedores?.nombre || (
                    <span className="text-slate-400 italic">Sin asignar</span>
                  )}
                </td>

                <td className="px-5 py-4 text-right whitespace-nowrap">
                  <p className="font-black text-slate-800">
                    Bs {Number(p.precio_venta ?? 0).toFixed(2)}
                  </p>
                  <p className="text-[11px] font-medium text-slate-400">
                    Compra: Bs {Number(p.precio_compra ?? 0).toFixed(2)}
                  </p>
                </td>

                <td className="px-5 py-4 whitespace-nowrap">
                  <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => onUpdateStock(p, -1)}
                      disabled={stockActual <= 0}
                      className="p-1.5 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 border border-slate-200/60 transition cursor-pointer"
                      title="Restar 1 unidad"
                    >
                      <Minus size={14} />
                    </button>

                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-black inline-flex items-center gap-1 ${
                        stockActual <= 0
                          ? "bg-rose-100 text-rose-700"
                          : esCritico
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                      title={`Mínimo: ${stockMinimo}`}
                    >
                      {esCritico && <AlertCircle size={13} />}
                      {stockActual}
                    </span>

                    <button
                      type="button"
                      onClick={() => onUpdateStock(p, 1)}
                      className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/60 transition cursor-pointer"
                      title="Sumar 1 unidad"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </td>

                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(p)}
                      className="p-2 rounded-xl text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                      title="Editar producto"
                    >
                      <Edit2 size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(p.id)}
                      className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      title="Eliminar producto"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}