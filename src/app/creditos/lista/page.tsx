"use client";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export default function CreditosPage() {
  const [clientes, setClientes] = useState<any>({});

  useEffect(() => {
    const fetchCreditos = async () => {
      // Consultamos créditos incluyendo el detalle y nombre del producto
      const { data, error } = await supabase
        .from('creditos')
        .select(`
          nombre_cliente, 
          total_credito, 
          fecha_inicio,
          usuarios(nombre),
          detalle_creditos(
            cantidad, 
            precio_unitario, 
            productos(nombre)
          )
        `)
        .eq('estado', 'pendiente');
      
      if (!error && data) {
        // Agrupamos la información por cliente
        const agrupado = data.reduce((acc: any, curr: any) => {
          if (!acc[curr.nombre_cliente]) {
            acc[curr.nombre_cliente] = {
              total: 0,
              responsable: curr.usuarios?.nombre || 'N/A',
              prestamos: []
            };
          }
          acc[curr.nombre_cliente].total += Number(curr.total_credito);
          acc[curr.nombre_cliente].prestamos.push({
            fecha: curr.fecha_inicio,
            detalles: curr.detalle_creditos
          });
          return acc;
        }, {});
        setClientes(agrupado);
      }
    };
    fetchCreditos();
  }, []);

  return (
    <div className="p-6">
       <header className="mb-8 flex justify-between items-center">
         <a href="/creditos" className="bg-white px-6 py-3 rounded-2xl font-black text-gray-700 shadow-sm border border-gray-100">← Volver</a>
           <h1 className="text-4xl font-black text-slate-900 tracking-tight"></h1>
         <a  className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black"></a>
      </header>
      <header className="mb-8">
        <h1 className="text-3xl font-black text-slate-900">Gestión de Créditos</h1>
        <p className="text-slate-400 font-medium">Detalle de cuentas por cobrar por cliente</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Object.entries(clientes).map(([nombre, info]: [string, any]) => (
          <div key={nombre} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
            <h2 className="text-xl font-bold text-slate-800 uppercase mb-4">{nombre}</h2>
            
            {/* Lista detallada de préstamos */}
            <div className="space-y-4 mb-6 max-h-60 overflow-y-auto pr-2">
              {info.prestamos.map((p: any, i: number) => (
                <div key={i} className="bg-slate-50 p-3 rounded-xl text-xs">
                  <p className="font-bold text-slate-500 mb-1">
                    {new Date(p.fecha).toLocaleDateString()}
                  </p>
                  {p.detalles.map((d: any, di: number) => (
                    <div key={di} className="flex justify-between text-slate-700">
                      <span>{d.cantidad}x {d.productos?.nombre || 'Producto'}</span>
                      <span className="font-semibold">Bs {Number(d.precio_unitario).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="border-t pt-4">
              <p className="text-slate-400 text-sm">Total acumulado</p>
              <p className="text-3xl font-black text-slate-900 mb-4">Bs {info.total.toFixed(2)}</p>
              <p className="text-[10px] text-slate-400 uppercase font-bold">Último responsable: {info.responsable}</p>
            </div>

            <div className="flex gap-2 mt-6">
              <Link 
                href={`/creditos/cobrar?cliente=${encodeURIComponent(nombre)}`}
                className="flex-1 bg-green-500 text-center text-white font-bold py-2 rounded-xl hover:bg-green-600 transition-colors"
              >
                Cobrar
              </Link>
              <Link 
                href={`/creditos/nuevo?cliente=${encodeURIComponent(nombre)}`}
                className="flex-1 bg-slate-100 text-center text-slate-700 font-bold py-2 rounded-xl hover:bg-slate-200 transition-colors"
              >
                + Fiar
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}