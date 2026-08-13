"use client";
import { useState } from 'react';

export default function FormularioApertura({ onAbrir, cargando }: { onAbrir: (i: any) => void, cargando: boolean }) {
  const [iniciales, setIniciales] = useState({ bebidas: '', snacks: '', helados: '', otros: '' });

  // Objeto para "traducción" visual
  const etiquetas: Record<string, string> = {
    bebidas: 'Bebidas',
    snacks: 'Snacks',
    helados: 'Helados',
    otros: 'Vitrina' // Aquí definimos que "otros" se muestre como "Vitrina"
  };

  return (
    <div className="p-12 max-w-lg mx-auto">
      <div className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
        <h1 className="text-2xl font-black mb-6">Iniciar Caja por Categorías</h1>
        <div className="grid grid-cols-2 gap-4 mb-6">
          {Object.keys(iniciales).map((cat) => (
            <div key={cat}>
              {/* Usamos el mapa de etiquetas aquí */}
              <label className="text-xs font-bold uppercase text-gray-400">
                {etiquetas[cat] || cat}
              </label>
              <input 
                type="number" className="w-full p-3 border rounded-xl bg-gray-50" placeholder="0.00"
                value={iniciales[cat as keyof typeof iniciales]} 
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                onChange={(e) => setIniciales({...iniciales, [cat]: e.target.value})} 
              />
            </div>
          ))}
        </div>
        <button 
          onClick={() => onAbrir(iniciales)} disabled={cargando} 
          className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold hover:bg-indigo-700 transition-all"
        >
          {cargando ? 'Abriendo...' : 'Confirmar Apertura'}
        </button>
      </div>
    </div>
  );
}