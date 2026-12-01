"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "../../../../lib/supabase";
import UsuarioForm from "./UsuarioForm";
import UsuarioTable from "./UsuarioTable";
import { Search, Users, ShieldCheck, CheckCircle2 } from "lucide-react";

export default function GestionUsuarios() {
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    nombre: "",
    rol: "responsable",
  });
  const [loading, setLoading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [editandoUsuario, setEditandoUsuario] = useState<any | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [mensaje, setMensaje] = useState("");

  const mostrarMensaje = (texto: string) => {
    setMensaje(texto);
    setTimeout(() => setMensaje(""), 3000);
  };

  const fetchUsuarios = async () => {
    const { data } = await supabase
      .from("usuarios")
      .select("*")
      .order("nombre", { ascending: true });
    if (data) setUsuarios(data);
  };

  useEffect(() => {
    fetchUsuarios();
    supabase.auth.getSession().then(({ data }) => {
      setCurrentUserId(data.session?.user.id || null);
    });
  }, []);

  const stats = useMemo(() => {
    const total = usuarios.length;
    const admins = usuarios.filter((u) => u.rol === "admin").length;
    const responsables = usuarios.filter((u) => u.rol !== "admin").length;
    return { total, admins, responsables };
  }, [usuarios]);

  const usuariosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return usuarios;
    return usuarios.filter(
      (u) =>
        u.nombre?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.rol?.toLowerCase().includes(q)
    );
  }, [usuarios, busqueda]);

  const limpiarFormulario = () => {
    setEditandoUsuario(null);
    setFormData({ email: "", password: "", nombre: "", rol: "responsable" });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: formData.email,
      password: formData.password,
      options: { data: { nombre: formData.nombre } },
    });

    if (authError) {
      alert(authError.message);
      setLoading(false);
      return;
    }

    await supabase.from("usuarios").insert([
      {
        id: authData.user?.id,
        email: formData.email,
        nombre: formData.nombre,
        rol: formData.rol,
        activo: true,
      },
    ]);

    mostrarMensaje("Usuario creado exitosamente");
    limpiarFormulario();
    await fetchUsuarios();
    setLoading(false);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase
      .from("usuarios")
      .update({ nombre: formData.nombre, rol: formData.rol })
      .eq("id", editandoUsuario.id);

    if (error) {
      alert("Error al actualizar: " + error.message);
    } else {
      mostrarMensaje("Usuario actualizado correctamente");
      limpiarFormulario();
      await fetchUsuarios();
    }
    setLoading(false);
  };

  const eliminarUsuario = async (id: string) => {
    if (!confirm("¿Estás seguro? Se eliminará de la tabla principal.")) return;
    const { error } = await supabase.from("usuarios").delete().eq("id", id);
    if (error) {
      alert("Error al eliminar: " + error.message);
    } else {
      mostrarMensaje("Usuario eliminado.");
      await fetchUsuarios();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
              Accesos y Roles
            </span>
            <h1 className="text-3xl font-black text-slate-900 mt-2">
              Gestión de Personal
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Administra cuentas de usuario, roles y permisos de operación.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="bg-slate-50 border border-slate-200/70 rounded-2xl px-4 py-3 text-center">
              <p className="text-[10px] font-black uppercase text-slate-400">Total</p>
              <p className="text-xl font-black text-slate-900 mt-0.5 flex items-center justify-center gap-1">
                <Users size={16} className="text-indigo-600" />
                {stats.total}
              </p>
            </div>
            <div className="bg-indigo-50/70 border border-indigo-200/70 rounded-2xl px-4 py-3 text-center">
              <p className="text-[10px] font-black uppercase text-indigo-700">Admins</p>
              <p className="text-xl font-black text-indigo-900 mt-0.5 flex items-center justify-center gap-1">
                <ShieldCheck size={16} className="text-indigo-600" />
                {stats.admins}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200/70 rounded-2xl px-4 py-3 text-center">
              <p className="text-[10px] font-black uppercase text-slate-400">Turno</p>
              <p className="text-xl font-black text-slate-900 mt-0.5">
                {stats.responsables}
              </p>
            </div>
          </div>
        </header>

        {mensaje && (
          <div className="bg-emerald-600 text-white px-5 py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm">
            <CheckCircle2 size={18} />
            <span>{mensaje}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-4">
            <UsuarioForm
              formData={formData}
              setFormData={setFormData}
              editandoUsuario={editandoUsuario}
              loading={loading}
              onSubmit={editandoUsuario ? handleUpdate : handleCreate}
              onCancel={limpiarFormulario}
            />
          </section>

          <section className="lg:col-span-8 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-4">
              <div className="relative">
                <Search
                  size={18}
                  className="text-slate-400 absolute left-4 top-1/2 -translate-y-1/2"
                />
                <input
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 outline-none transition"
                  placeholder="Buscar por nombre, correo o rol..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
              </div>
            </div>

            <UsuarioTable
              usuarios={usuariosFiltrados}
              currentUserId={currentUserId}
              onEdit={(u: any) => {
                setEditandoUsuario(u);
                setFormData({
                  email: u.email || "",
                  password: "",
                  nombre: u.nombre || "",
                  rol: u.rol || "responsable",
                });
              }}
              onDelete={eliminarUsuario}
            />
          </section>
        </div>
      </div>
    </div>
  );
}