"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { Truck, UserPlus } from "lucide-react";

interface ProveedorManagerProps {
  onCreated?: () => void;
}

export default function ProveedorManager({ onCreated }: ProveedorManagerProps) {
  const [formData, setFormData] = useState({
    nombre: "",
    contacto: "",
    telefono: "",
    email: "",
  });
  const [guardando, setGuardando] = useState(false);

  const agregarProveedor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre.trim()) {
      alert("El nombre es obligatorio");
      return;
    }

    setGuardando(true);
    const { error } = await supabase.from("proveedores").insert([
      {
        nombre: formData.nombre.trim(),
        contacto: formData.contacto.trim() || null,
        telefono: formData.telefono.trim() || null,
        email: formData.email.trim() || null,
      },
    ]);
    setGuardando(false);

    if (error) {
      alert("Error al guardar proveedor: " + error.message);
      return;
    }

    setFormData({ nombre: "", contacto: "", telefono: "", email: "" });
    onCreated?.();
    alert("Proveedor agregado correctamente");
  };

  const inputClass =
    "w-full bg-slate-50 border border-slate-200/90 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition";

  const labelClass =
    "block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5";

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl">
      <div className="flex items-center gap-3 pb-5 mb-6 border-b border-slate-100">
        <div className="h-10 w-10 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center">
          <Truck size={20} />
        </div>
        <div>
          <h3 className="text-lg font-black text-slate-900">Gestionar Proveedores</h3>
          <p className="text-xs text-slate-500">
            Registra nuevos distribuidores para asignar a tus productos
          </p>
        </div>
      </div>

      <form onSubmit={agregarProveedor} className="space-y-4">
        <div>
          <label className={labelClass}>Nombre del proveedor</label>
          <input
            className={inputClass}
            placeholder="Ej. Distribuidora Central"
            value={formData.nombre}
            onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
            required
          />
        </div>

        <div>
          <label className={labelClass}>Nombre del contacto</label>
          <input
            className={inputClass}
            placeholder="Ej. Carlos Mendoza"
            value={formData.contacto}
            onChange={(e) => setFormData({ ...formData, contacto: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelClass}>Teléfono</label>
            <input
              className={inputClass}
              placeholder="Ej. 70012345"
              value={formData.telefono}
              onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
            />
          </div>

          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              className={inputClass}
              placeholder="correo@empresa.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={guardando}
          className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white py-3.5 px-5 rounded-2xl text-sm font-black inline-flex items-center justify-center gap-2 transition cursor-pointer mt-2"
        >
          <UserPlus size={17} />
          {guardando ? "Guardando..." : "Guardar Proveedor"}
        </button>
      </form>
    </div>
  );
}