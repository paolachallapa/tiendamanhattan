"use client";

import { UserPlus, UserCog, Save, X } from "lucide-react";

export default function UsuarioForm({
  formData,
  setFormData,
  editandoUsuario,
  loading,
  onSubmit,
  onCancel,
}: any) {
  const inputClass =
    "w-full bg-slate-50 border border-slate-200/90 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition";

  const disabledInputClass =
    "w-full bg-slate-100 border border-slate-200/70 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-400 cursor-not-allowed outline-none";

  const labelClass =
    "block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5";

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3 pb-5 mb-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            {editandoUsuario ? <UserCog size={20} /> : <UserPlus size={20} />}
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {editandoUsuario ? "Editar Usuario" : "Nuevo Usuario"}
            </h2>
            <p className="text-xs text-slate-500">
              {editandoUsuario
                ? "Actualiza nombre y nivel de acceso"
                : "Crea una cuenta y asigna su rol"}
            </p>
          </div>
        </div>

        {editandoUsuario && (
          <span className="text-[11px] font-black uppercase px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200/70">
            Edición
          </span>
        )}
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className={labelClass}>Nombre completo</label>
          <input
            className={inputClass}
            placeholder="Ej. María Quispe"
            value={formData.nombre}
            onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
            required
          />
        </div>

        <div>
          <label className={labelClass}>Correo electrónico</label>
          <input
            type="email"
            className={editandoUsuario ? disabledInputClass : inputClass}
            placeholder="correo@ejemplo.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            disabled={!!editandoUsuario}
            required
          />
        </div>

        {!editandoUsuario && (
          <div>
            <label className={labelClass}>Contraseña</label>
            <input
              type="password"
              className={inputClass}
              placeholder="Mínimo 6 caracteres"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
          </div>
        )}

        <div>
          <label className={labelClass}>Rol del sistema</label>
          <select
            className={inputClass}
            value={formData.rol}
            onChange={(e) => setFormData({ ...formData, rol: e.target.value })}
          >
            <option value="responsable">Responsable</option>
            <option value="subadmin">SubAdministrador</option>
            <option value="admin">Administrador</option>
          </select>
        </div>

        <div className="pt-2 space-y-2.5">
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black py-3.5 px-5 rounded-2xl text-sm inline-flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
          >
            <Save size={17} />
            {loading
              ? "Procesando..."
              : editandoUsuario
              ? "Guardar Cambios"
              : "Crear Usuario"}
          </button>

          {editandoUsuario && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-black py-3 px-4 rounded-2xl text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <X size={15} />
              Cancelar edición
            </button>
          )}
        </div>
      </form>
    </div>
  );
}