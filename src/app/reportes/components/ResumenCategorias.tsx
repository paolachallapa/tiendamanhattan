export default function ResumenCategorias({ resumen }: any) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {Object.entries(resumen).map(([cat, val]: any) => {
        // Definición de estilos por categoría
        const config: Record<string, { bg: string, text: string, icon: string, border: string }> = {
          bebidas: { bg: 'bg-blue-50', text: 'text-blue-600', icon: '🥤', border: 'border-blue-100' },
          snacks: { bg: 'bg-amber-50', text: 'text-amber-600', icon: '🍿', border: 'border-amber-100' },
          helados: { bg: 'bg-pink-50', text: 'text-pink-600', icon: '🍦', border: 'border-pink-100' },
          otros: { bg: 'bg-slate-50', text: 'text-slate-600', icon: '📦', border: 'border-slate-100' }
        };

        const style = config[cat] || config['otros'];

        return (
          <div 
            key={cat} 
            className={`group relative bg-white p-6 rounded-3xl border ${style.border} shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden`}
          >
            <div className="flex justify-between items-start mb-4">
              <p className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">{cat}</p>
              <span className="text-xl">{style.icon}</span>
            </div>
            
            <div className="flex flex-col">
              <span className="text-4xl font-black text-slate-900">{val.cantidad}</span>
              <span className={`text-sm font-bold ${style.text} ${style.bg} px-3 py-1 rounded-full w-fit mt-2`}>
                Bs. {val.monto.toFixed(2)}
              </span>
            </div>
            
            {/* Barra de color inferior fija */}
            <div className={`absolute bottom-0 left-0 w-full h-1.5 ${style.text.replace('text', 'bg').replace('-600', '-400')}`} />
          </div>
        );
      })}
    </div>
  );
}