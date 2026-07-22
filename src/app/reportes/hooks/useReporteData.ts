import { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';

export const useReporteData = () => {
  const [ventas, setVentas] = useState<any[]>([]);
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [fechaFin, setFechaFin] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => { cargarReportes(); }, [fechaInicio, fechaFin]);

  const cargarReportes = async () => {
    const { data } = await supabase
      .from('ventas')
      .select(`id, total, fecha, usuario_id, monto_efectivo, monto_qr, usuarios(nombre), detalle_ventas(cantidad, precio_unitario, productos(categoria))`)
      .gte('fecha', `${fechaInicio}T00:00:00`)
      .lte('fecha', `${fechaFin}T23:59:59`)
      .order('fecha', { ascending: false });
    setVentas(data || []);
  };

  const totalGeneral = ventas.reduce((acc, v) => acc + (v.total || 0), 0);
  
   const calcularResumen = () => {
    const resumen: Record<string, { cantidad: number, monto: number }> = {
      bebidas: { cantidad: 0, monto: 0 },
      snacks: { cantidad: 0, monto: 0 },
      helados: { cantidad: 0, monto: 0 },
      otros: { cantidad: 0, monto: 0 }
    };
  ventas.forEach(venta => {
      venta.detalle_ventas?.forEach((dv: any) => {
        const cat = (dv.productos?.categoria?.toLowerCase() || 'otros');
        const key = resumen.hasOwnProperty(cat) ? cat : 'otros';
        resumen[key].cantidad += dv.cantidad || 0;
        resumen[key].monto += (dv.cantidad * dv.precio_unitario) || 0;
      });
    });
    return resumen;
  };
  const descargarCSV = () => {
    const csvContent = ["ID,Fecha,Usuario,Total", ...ventas.map(v => `${v.id},${v.fecha},${v.usuarios?.nombre},${v.total}`)].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_${fechaInicio}.csv`;
    a.click();
  };

  return { ventas, fechaInicio, setFechaInicio, fechaFin, setFechaFin, totalGeneral, ticketPromedio: ventas.length ? totalGeneral/ventas.length : 0, resumen: calcularResumen(), descargarCSV };
};