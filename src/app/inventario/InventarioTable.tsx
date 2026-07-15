import { Edit2, Trash2, Plus, Minus, AlertCircle } from "lucide-react";

export default function InventarioTable({
  productos,
  onEdit,
  onDelete,
  onUpdateStock,
}: any) {
  return (
    <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-white">
      <table className="w-full text-left">
        <thead className="bg-gray-50 uppercase text-xs font-black text-gray-400">
          <tr>
            <th className="px-8 py-5">Producto</th>
            <th className="px-8 py-5">Proveedor</th>
            <th className="px-8 py-5">Stock</th>
            <th className="px-8 py-5 text-center">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {productos.map((p: any) => (
            <tr key={p.id}>
              <td className="px-8 py-5 font-bold">{p.nombre}</td>
              
              {/* Columna Proveedor */}
              <td className="px-8 py-5 font-bold text-gray-500">
                {p.proveedores?.nombre || "Sin asignar"}
              </td>

              <td className="px-8 py-5">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onUpdateStock(p, -1)}
                    className="p-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 transition"
                  >
                    <Minus size={16} />
                  </button>
                  
                  <span className={`px-4 py-1 rounded-full text-xs font-black flex items-center gap-1 ${
                    p.stock_actual <= p.stock_minimo 
                      ? "bg-rose-100 text-rose-700" 
                      : "bg-emerald-100 text-emerald-700"
                  }`}>
                    {p.stock_actual <= p.stock_minimo && <AlertCircle size={14} />} 
                    {p.stock_actual}
                  </span>
                  
                  <button
                    onClick={() => onUpdateStock(p, 1)}
                    className="p-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 transition"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </td>

              <td className="px-10 py-6 flex justify-center gap-4">
                <button
                  onClick={() => onEdit(p)}
                  className="text-indigo-600 hover:text-indigo-800 transition"
                >
                  <Edit2 size={20} />
                </button>
                <button
                  onClick={() => onDelete(p.id)}
                  className="text-rose-500 hover:text-rose-700 transition"
                >
                  <Trash2 size={20} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}