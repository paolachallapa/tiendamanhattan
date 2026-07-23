"use client";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export default function CreditosDashboard() {
  const [stats, setStats] = useState({ total: 0, activas: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      // Consultamos todos los créditos pendientes
      const { data, error } = await supabase
        .from('creditos')
        .select('total_credito')
        .eq('estado', 'pendiente');

      if (!error && data) {
        // Sumamos el total y contamos la cantidad de registros
        const total = data.reduce((acc, curr) => acc + Number(curr.total_credito), 0);
        setStats({
          total: total,
          activas: data.length
        });
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto min-h-screen bg-slate-50">
      {/* Header */}
      <header className="mb-8 flex justify-between items-center">
         <a href="/dashboard" className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100">← Volver</a>
           <h1 className="text-4xl font-black text-slate-900 tracking-tight">Créditos y Fíos</h1>
         <a  className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black"></a>
      </header>
       
        
    

      {/* Grid de Acciones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link 
          href="/creditos/nuevo" 
          className="group relative bg-indigo-600 p-8 rounded-3xl text-white shadow-lg hover:shadow-2xl hover:bg-indigo-700 transition-all duration-300 overflow-hidden"
        >
          <div className="relative z-10">
            <div className="text-4xl mb-4 group-hover:scale-110 transition-transform duration-300">➕</div>
            <h2 className="text-2xl font-bold mb-2">Registrar Nuevo</h2>
            <p className="text-indigo-100">Crea un nuevo fío detallado. Puedes agregar múltiples productos.</p>
          </div>
          <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-indigo-500 rounded-full opacity-50 group-hover:scale-150 transition-transform duration-500"></div>
        </Link>

        <Link 
          href="/creditos/lista" 
          className="group bg-white p-8 rounded-3xl shadow-lg border border-slate-200 hover:shadow-xl transition-all duration-300"
        >
          <div className="text-4xl mb-4 group-hover:scale-110 transition-transform duration-300">📋</div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Cobros o adiciones </h2>
          <p className="text-slate-500">Consulta el historial de clientes, revisa saldos pendientes y procesa pagos.</p>
        </Link>
        <Link 
          href="/creditos/directorio" 
          className="group bg-white p-8 rounded-3xl shadow-lg border border-slate-200 hover:shadow-xl transition-all duration-300"
        >
          <div className="text-4xl mb-4 group-hover:scale-110 transition-transform duration-300">📋</div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Ver Lista de creditos</h2>
          <p className="text-slate-500">Consulta el historial de clientes, revisa saldos pendientes y completados.</p>
        </Link>
      </div>

      {/* Stats Section Conectada a Supabase */}
      <div className="mt-8 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-wrap gap-8">
        <div>
          <p className="text-xs font-bold uppercase text-slate-400">Total por cobrar</p>
          <p className="text-2xl font-black text-slate-900">Bs {stats.total.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase text-slate-400">Deudas activas</p>
          <p className="text-2xl font-black text-slate-900">{stats.activas}</p>
        </div>
      </div>
    </div>
  );
}