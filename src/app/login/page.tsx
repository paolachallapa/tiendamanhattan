"use client";

import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      alert("Error: " + error.message);
      setLoading(false);
    } else {
      router.push('/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-100 p-6">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl shadow-indigo-100 p-10 border border-white">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black text-gray-900 tracking-tighter">Bienvenido</h1>
          <p className="text-indigo-600 font-medium mt-1">Inicia sesión en Tienda Manhattan</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Correo electrónico</label>
            <input 
              type="email" 
              className="w-full bg-gray-100 rounded-2xl p-4 font-bold text-gray-800 outline-none focus:ring-4 focus:ring-indigo-200 transition"
              placeholder="nombre@ejemplo.com"
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          
          <div>
            <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Contraseña</label>
            <input 
              type="password" 
              className="w-full bg-gray-100 rounded-2xl p-4 font-bold text-gray-800 outline-none focus:ring-4 focus:ring-indigo-200 transition"
              placeholder="••••••••"
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 transition shadow-lg shadow-indigo-200 active:scale-95"
          >
            {loading ? 'Accediendo...' : 'Ingresar al sistema'}
          </button>
        </form>
      </div>
    </div>
  );
}