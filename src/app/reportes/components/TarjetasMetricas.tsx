export default function TarjetasMetricas({ 
  totalGeneral, 
  totalEfectivo, // Nuevo prop
  totalQR,       // Nuevo prop
  cantidad, 
  ticketPromedio 
}: any) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Tarjeta de Total con Desglose */}
      <div className="bg-emerald-600 p-8 rounded-3xl text-white shadow-lg md:col-span-1">
        <p className="opacity-80 font-bold uppercase text-sm">Total Vendido</p>
        <p className="text-5xl font-black mt-2 mb-4">Bs {totalGeneral?.toFixed(2) || "0.00"}</p>
        
        <div className="flex gap-4 border-t border-emerald-500 pt-4">
          <div>
            <p className="text-emerald-100 text-xs font-bold uppercase opacity-70">Efectivo</p>
            <p className="font-bold">Bs {totalEfectivo?.toFixed(2) || "0.00"}</p>
          </div>
          <div>
            <p className="text-emerald-100 text-xs font-bold uppercase opacity-70">QR</p>
            <p className="font-bold">Bs {totalQR?.toFixed(2) || "0.00"}</p>
          </div>
        </div>
      </div>

      {/* Cantidad de Ventas */}
      <div className="bg-white p-8 rounded-3xl border-b-4 border-blue-500 shadow-sm flex flex-col justify-center">
        <p className="text-gray-400 font-bold uppercase text-sm">Cantidad Ventas</p>
        <p className="text-5xl font-black mt-2">{cantidad || 0}</p>
      </div>

      {/* Ticket Promedio */}
      <div className="bg-white p-8 rounded-3xl border-b-4 border-amber-500 shadow-sm flex flex-col justify-center">
        <p className="text-gray-400 font-bold uppercase text-sm">Ticket Promedio</p>
        <p className="text-5xl font-black mt-2">Bs {ticketPromedio?.toFixed(2) || "0.00"}</p>
      </div>
    </div>
  );
}