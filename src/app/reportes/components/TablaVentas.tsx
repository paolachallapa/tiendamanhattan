export default function TablaVentas({ ventas }: any) {
  return (
    <div className="bg-white p-10 rounded-3xl shadow-sm border border-gray-100">
      <table className="w-full">
        <thead>
          <tr className="text-left text-gray-400 text-sm font-bold uppercase border-b border-gray-100">
            <th className="pb-6">Usuario</th>
            <th className="pb-6">Fecha</th>
            <th className="pb-6">Método</th>
            <th className="pb-6 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {ventas.map((v: any) => (
            <tr key={v.id} className="hover:bg-gray-50 transition-colors">
              <td className="py-6 font-semibold">{v.usuarios?.nombre || 'N/A'}</td>
              <td className="py-6 text-gray-600">{new Date(v.fecha).toLocaleString()}</td>
              <td className="py-6">{v.monto_qr > 0 ? 'QR' : 'Efectivo'}</td>
              <td className="py-6 text-right font-black">${v.total.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}