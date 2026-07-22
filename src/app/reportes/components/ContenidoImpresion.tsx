import { forwardRef } from 'react';

const ContenidoImpresion = forwardRef(({ ventas, total }: any, ref: any) => (
  <div ref={ref} className="p-10">
    <h1 className="text-3xl font-black mb-6">Reporte de Ventas</h1>
    <table className="w-full border-collapse">
      <tbody>
        {ventas.map((v: any) => (
          <tr key={v.id} className="border-b">
            <td className="py-2">{new Date(v.fecha).toLocaleString()}</td>
            <td className="py-2">{v.usuarios?.nombre}</td>
            <td className="text-right py-2">${v.total.toFixed(2)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <p className="text-2xl font-black mt-6">TOTAL: Bs.{total.toFixed(2)}</p>
  </div>
));

ContenidoImpresion.displayName = 'ContenidoImpresion';
export default ContenidoImpresion;