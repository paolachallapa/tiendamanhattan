"use client";
import { useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function ProveedorManager() {
  const [formData, setFormData] = useState({
    nombre: '',
    contacto: '',
    telefono: '',
    email: ''
  });

  const agregarProveedor = async () => {
    if (!formData.nombre) return alert('El nombre es obligatorio');
    
    await supabase.from('proveedores').insert([formData]);
    
    setFormData({ nombre: '', contacto: '', telefono: '', email: '' });
    alert('Proveedor agregado correctamente');
  };

  return (
    <div className="bg-white p-8 rounded-3xl shadow-xl mt-8">
      <h3 className="text-xl font-black mb-6">Gestionar Proveedores</h3>
      
      <div className="space-y-3">
        <input 
          className="w-full bg-gray-100 rounded-2xl p-4 font-bold"
          placeholder="Nombre del proveedor"
          value={formData.nombre}
          onChange={e => setFormData({...formData, nombre: e.target.value})}
        />
        <input 
          className="w-full bg-gray-100 rounded-2xl p-4 font-bold"
          placeholder="Nombre del contacto"
          value={formData.contacto}
          onChange={e => setFormData({...formData, contacto: e.target.value})}
        />
        <div className="grid grid-cols-2 gap-3">
          <input 
            className="bg-gray-100 rounded-2xl p-4 font-bold"
            placeholder="Teléfono"
            value={formData.telefono}
            onChange={e => setFormData({...formData, telefono: e.target.value})}
          />
          <input 
            className="bg-gray-100 rounded-2xl p-4 font-bold"
            placeholder="Email"
            value={formData.email}
            onChange={e => setFormData({...formData, email: e.target.value})}
          />
        </div>
        
        <button 
          onClick={agregarProveedor} 
          className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black hover:bg-indigo-700 transition"
        >
          Guardar Proveedor
        </button>
      </div>
    </div>
  );
}