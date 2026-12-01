"use client";

import { Edit2, Trash2, Shield, Users } from "lucide-react";

function badgeRol(rol: string) {
  const r = (rol || "").toLowerCase();
  if (r === "admin") {
    return "bg-indigo-100 text-indigo-800 border border-indigo-200/70";
  }
  if (r === "subadmin") {
    return "bg-purple-100 text-purple-800 border border-purple-200/70";
  }
  return "bg-slate-100 text-slate-700 border border-slate-200/80";
}

export default function UsuarioTable({
  usuarios,
  currentUserId,
  onEdit,
  onDelete,
}: any) {
  if (!usuarios || usuarios.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm py-14 px-6 text-center">
        <Users size={32} className="mx-auto text-slate-300 mb-2" />
        <p className="text-sm font-bold text-slate-600">
          No hay usuarios registrados que coincidan
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-black uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-6 py-4">Usuario</th>
              <th className="px-5 py-4">Rol</th>
              <th className="px-5 py-4">Estado</th>
              <th className="px-6 py-4 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {usuarios.map((u: any) => {
              const esUsuarioActual = u.id === currentUserId;
              const estaActivo = u.activo !== false;

              return (
                <tr key={u.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-slate-900">{u.nombre}</p>
                      {esUsuarioActual && (
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                          Tú
                        </span>
                      )}
                    </div>
                    {u.email && (
                      <p className="text-xs text-slate-400 mt-0.5">{u.email}</p>
                    )}
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wide ${badgeRol(
                        u.rol
                      )}`}
                    >
                      <Shield size={12} />
                      {u.rol}
                    </span>
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${
                        estaActivo
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {estaActivo ? "Activo" : "Inactivo"}
                    </span>
                  </td>

                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEdit(u)}
                        className="p-2 rounded-xl text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                        title="Editar usuario"
                      >
                        <Edit2 size={17} />
                      </button>
                      <button
                        type="button"
                        disabled={esUsuarioActual}
                        onClick={() => onDelete(u.id)}
                        className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                        title={
                          esUsuarioActual
                            ? "No puedes eliminar tu propio usuario"
                            : "Eliminar usuario"
                        }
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
    </div>
  );
}