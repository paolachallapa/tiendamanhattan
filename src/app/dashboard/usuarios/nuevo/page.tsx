"use client";
import { useState, useEffect } from 'react';
import { supabase } from '../../../../lib/supabase';
import UsuarioForm from './UsuarioForm';
import UsuarioTable from './UsuarioTable';

export default function GestionUsuarios() {
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [formData, setFormData] = useState({ email: '', password: '', nombre: '', rol: 'responsable' });
  const [loading, setLoading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [editandoUsuario, setEditandoUsuario] = useState<any | null>(null);

  const fetchUsuarios = async () => {
    const { data } = await supabase.from('usuarios').select('*');
    if (data) setUsuarios(data);
  };

  useEffect(() => {
    fetchUsuarios();
    supabase.auth.getSession().then(({ data }) => {
      setCurrentUserId(data.session?.user.id || null);
    });
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: formData.email,
      password: formData.password,
      options: { data: { nombre: formData.nombre } }
    });

    if (authError) { alert(authError.message); setLoading(false); return; }

    await supabase.from('usuarios').insert([{
      id: authData.user?.id,
      email: formData.email,
      nombre: formData.nombre,
      rol: formData.rol,
      activo: true
    }]);

    alert("Usuario creado exitosamente");
    setFormData({ email: '', password: '', nombre: '', rol: 'responsable' });
    fetchUsuarios();
    setLoading(false);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase
      .from('usuarios')
      .update({ nombre: formData.nombre, rol: formData.rol })
      .eq('id', editandoUsuario.id);

    if (error) {
      alert("Error al actualizar: " + error.message);
    } else {
      alert("Usuario actualizado correctamente");
      setEditandoUsuario(null);
      setFormData({ email: '', password: '', nombre: '', rol: 'responsable' });
      fetchUsuarios();
    }
    setLoading(false);
  };

  const eliminarUsuario = async (id: string) => {
    if (!confirm("¿Estás seguro? Se eliminará de la tabla principal.")) return;
    const { error } = await supabase.from('usuarios').delete().eq('id', id);
    if (error) alert("Error al eliminar: " + error.message);
    else {
      alert("Usuario eliminado.");
      fetchUsuarios();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 p-6 md:p-12">
      <div className="max-w-6xl mx-auto">
        <header className="mb-10 flex items-center justify-between">
             <a href="/dashboard" className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100">← Volver</a>
       
          <h1 className="text-4xl font-black text-gray-900 tracking-tighter">Gestión de Personal</h1>
        </header>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <section className="lg:col-span-1">
            <UsuarioForm 
              formData={formData} 
              setFormData={setFormData} 
              editandoUsuario={editandoUsuario} 
              loading={loading} 
              onSubmit={editandoUsuario ? handleUpdate : handleCreate} 
              onCancel={() => { setEditandoUsuario(null); setFormData({email:'', password:'', nombre:'', rol:'responsable'}) }} 
            />
          </section>
          <section className="lg:col-span-2">
            <UsuarioTable 
              usuarios={usuarios} 
              currentUserId={currentUserId} 
              onEdit={(u: any) => { setEditandoUsuario(u); setFormData({email: u.email, password: '', nombre: u.nombre, rol: u.rol}) }} 
              onDelete={eliminarUsuario} 
            />
          </section>
        </div>
      </div>
    </div>
  );
}