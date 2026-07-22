export default function HeaderReporte({ fechaInicio, setFechaInicio, fechaFin, setFechaFin, handlePrint, descargarCSV }: any) {
  return (
    <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
      <div className="space-y-1">
        <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">Reporte de Ventas</h1>
        <p className="text-slate-400 font-medium">Analiza el rendimiento y métricas de tus ventas</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <input type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} className="p-2 border rounded-xl" />
        <input type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} className="p-2 border rounded-xl" />
        <button onClick={handlePrint} className="bg-slate-900 text-white px-5 py-3 rounded-2xl font-bold">Imprimir</button>
        <button onClick={descargarCSV} className="bg-emerald-600 text-white px-5 py-3 rounded-2xl font-bold">CSV</button>
      </div>
    </header>
  );
}