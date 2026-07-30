import { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';

export const useReporteData = () => {
  const [ventas, setVentas] = useState<any[]>([]);
  const [creditos, setCreditos] = useState<any[]>([]);
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [fechaFin, setFechaFin] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => { cargarReportes(); }, [fechaInicio, fechaFin]);

  const cargarReportes = async () => {
    // Definimos el rango exacto asegurando el inicio a las 00:00:00 y fin a las 23:59:59 con formato UTC estricto
    const inicioFiltro = new Date(`${fechaInicio}T00:00:00`).toISOString();
    const finFiltro = new Date(`${fechaFin}T23:59:59`).toISOString();

    // 1. Cargar Ventas normales
    const { data: ventasData } = await supabase
      .from('ventas')
      .select(`id, total, fecha, usuario_id, monto_efectivo, monto_qr, usuarios(nombre), detalle_ventas(cantidad, precio_unitario, productos(categoria))`)
      .gte('fecha', inicioFiltro)
      .lte('fecha', finFiltro)
      .order('fecha', { ascending: false });
    
    setVentas(ventasData || []);

    // 2. Cargar Créditos
    const { data: creditosData } = await supabase
      .from('creditos')
      .select(`id, total_credito, fecha_inicio, usuarios(nombre), detalle_creditos(cantidad, precio_unitario, productos(categoria))`)
      .gte('fecha_inicio', inicioFiltro)
      .lte('fecha_inicio', finFiltro);

    setCreditos(creditosData || []);
  };

  const totalGeneral = ventas.reduce((acc, v) => acc + (v.total || 0), 0);
  
  const calcularResumen = () => {
    const resumen: Record<string, { cantidad: number, monto: number }> = {
      bebidas: { cantidad: 0, monto: 0 },
      snacks: { cantidad: 0, monto: 0 },
      helados: { cantidad: 0, monto: 0 },
      otros: { cantidad: 0, monto: 0 }
    };

    // A. Sumar productos de VENTAS normales
    ventas.forEach(venta => {
      venta.detalle_ventas?.forEach((dv: any) => {
        const cat = (dv.productos?.categoria?.toLowerCase() || 'otros');
        const key = resumen.hasOwnProperty(cat) ? cat : 'otros';
        resumen[key].cantidad += dv.cantidad || 0;
        resumen[key].monto += (dv.cantidad * dv.precio_unitario) || 0;
      });
    });

    // B. Sumar productos de CRÉDITOS para unificar stock/salidas
    creditos.forEach(credito => {
      credito.detalle_creditos?.forEach((dc: any) => {
        const cat = (dc.productos?.categoria?.toLowerCase() || 'otros');
        const key = resumen.hasOwnProperty(cat) ? cat : 'otros';
        resumen[key].cantidad += dc.cantidad || 0;
        resumen[key].monto += (dc.cantidad * dc.precio_unitario) || 0;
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

  return { 
    ventas, 
    fechaInicio, 
    setFechaInicio, 
    fechaFin, 
    setFechaFin, 
    totalGeneral, 
    ticketPromedio: ventas.length ? totalGeneral/ventas.length : 0, 
    resumen: calcularResumen(), 
    descargarCSV 
  };
};