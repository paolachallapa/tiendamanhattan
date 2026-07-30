export default function TarjetasMetricas({ totalGeneral, cantidad, ticketPromedio }: any) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-emerald-600 p-8 rounded-3xl text-white shadow-lg">
        <p className="opacity-80 font-bold uppercase">Total Vendido</p>
        <p className="text-5xl font-black mt-2">Bs {totalGeneral.toFixed(2)}</p>
      </div>
      <div className="bg-white p-8 rounded-3xl border-b-4 border-blue-500 shadow-sm">
        <p className="text-gray-400 font-bold uppercase">Cantidad Ventas</p>
        <p className="text-5xl font-black mt-2">{cantidad}</p>
      </div>
      <div className="bg-white p-8 rounded-3xl border-b-4 border-amber-500 shadow-sm">
        <p className="text-gray-400 font-bold uppercase">Ticket Promedio</p>
        <p className="text-5xl font-black mt-2">Bs {ticketPromedio.toFixed(2)}</p>
      </div>
    </div>
  );
}