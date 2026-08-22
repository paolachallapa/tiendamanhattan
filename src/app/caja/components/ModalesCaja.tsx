"use client";

export function ModalVentas({ isOpen, onClose, caja }: { isOpen: boolean; onClose: () => void; caja: any }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-6">
        <div className="flex justify-between items-center border-b pb-4">
          <h3 className="text-lg font-black text-gray-800 uppercase tracking-wide">Desglose de Ventas Totales</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 font-bold text-xl px-2">✕</button>
        </div>

        <div className="space-y-4">
          <div className="bg-teal-50 border border-teal-100 p-4 rounded-2xl flex justify-between items-center">
            <div>
              <p className="text-xs text-teal-600 font-bold uppercase">Total QR</p>
              <p className="text-sm text-gray-500">Ingresos digitales por ventas</p>
            </div>
            <p className="text-xl font-black text-teal-700">Bs{(caja.totalVentasQR || 0).toFixed(2)}</p>
          </div>

          <div className="bg-cyan-50 border border-cyan-100 p-4 rounded-2xl flex justify-between items-center">
            <div>
              <p className="text-xs text-cyan-600 font-bold uppercase">Total Ef. Movimientos</p>
              <p className="text-sm text-gray-500">Ingresos en efectivo</p>
            </div>
            <p className="text-xl font-black text-cyan-700">Bs{(caja.totalVentasEfectivo || 0).toFixed(2)}</p>
          </div>
          
          <div className="bg-orange-50 border border-cyan-100 p-4 rounded-2xl flex justify-between items-center">
            <div>
              <p className="text-xs text-orange-600 font-bold uppercase">Ventas Totales turno</p>
              <p className="text-sm text-gray-500">Ingresos generales</p>
            </div>
            <p className="text-xl font-black text-orange-700">Bs{caja.totalVentas.toFixed(2)}</p>
          </div>
        </div>

        <button onClick={onClose} className="w-full bg-gray-900 text-white py-3 rounded-2xl font-bold hover:bg-black transition-all">
          Cerrar
        </button>
      </div>
    </div>
  );
}

export function ModalDetalleFinal({ isOpen, onClose, caja }: { isOpen: boolean; onClose: () => void; caja: any }) {
  if (!isOpen) return null;

  const montoFinal = caja.monto_apertura + (caja.totalPagosCreditos || 0) + (caja.totalVentas - (caja.totalPagosCreditos || 0)) - caja.totalCompras;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-6">
        <div className="flex justify-between items-center border-b pb-4">
          <h3 className="text-lg font-black text-gray-800 uppercase tracking-wide">Desglose del Monto Final</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 font-bold text-xl px-2">✕</button>
        </div>

        <div className="space-y-4">
          <div className="bg-teal-50 border border-teal-100 p-4 rounded-2xl flex justify-between items-center">
            <div>
              <p className="text-xs text-teal-600 font-bold uppercase">Total QR</p>
              <p className="text-sm text-gray-500">Ingresos digitales del turno</p>
            </div>
            <p className="text-xl font-black text-teal-700">Bs{(caja.totalVentasQR || 0).toFixed(2)}</p>
          </div>

          <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl flex justify-between items-center">
            <div>
              <p className="text-xs text-blue-600 font-bold uppercase">Total Efectivo en Caja</p>
              <p className="text-sm text-gray-500">Apertura + Ef. Movimientos</p>
            </div>
            <p className="text-xl font-black text-blue-700">Bs{(caja.totalVentasEfectivo + caja.monto_apertura - caja.totalCompras || 0).toFixed(2)}</p>
          </div>

          <div className="bg-orange-50 border border-orange-100 p-4 rounded-2xl flex justify-between items-center">
            <div>
              <p className="text-xs text-orange-600 font-bold uppercase">Monto final de turno</p>
              <p className="text-sm text-gray-500">Total QR + Efectivo en Caja</p>
            </div>
            <p className="text-xl font-black text-orange-700">Bs{montoFinal.toFixed(2)}</p>
          </div>
        </div>

        <button onClick={onClose} className="w-full bg-gray-900 text-white py-3 rounded-2xl font-bold hover:bg-black transition-all">
          Cerrar
        </button>
      </div>
    </div>
  );
}