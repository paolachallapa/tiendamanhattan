"use client";
import { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { useReporteData } from './hooks/useReporteData'; // Hook personalizado
import HeaderReporte from './components/HeaderReporte';
import TarjetasMetricas from './components/TarjetasMetricas';
import ResumenCategorias from './components/ResumenCategorias';
import TablaVentas from './components/TablaVentas';
import ContenidoImpresion from './components/ContenidoImpresion';

export default function ReportesVentasPage() {
  const componentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: componentRef });
  
  const { 
    ventas, fechaInicio, setFechaInicio, fechaFin, setFechaFin, 
    totalGeneral, totalEfectivo, totalQR, ticketPromedio, resumen, descargarCSV 
  } = useReporteData();
  return (
    <div className="p-10 md:p-12 max-w-screen-2xl mx-auto space-y-8 min-h-screen bg-slate-50">
      <header className="mb-8 flex justify-between items-center">
          <h1 className="text-4xl font-black"></h1>
      </header>
      
      <HeaderReporte 
        fechaInicio={fechaInicio} setFechaInicio={setFechaInicio}
        fechaFin={fechaFin} setFechaFin={setFechaFin}
        handlePrint={handlePrint} descargarCSV={descargarCSV}
      />

      <TarjetasMetricas 
  totalGeneral={totalGeneral} 
  totalEfectivo={totalEfectivo} 
  totalQR={totalQR} 
  cantidad={ventas.length} 
  ticketPromedio={ticketPromedio} 
/>

      <ResumenCategorias resumen={resumen} />

      <TablaVentas ventas={ventas} />

      {/* Impresión */}
      <div className="hidden">
        <ContenidoImpresion ref={componentRef} ventas={ventas} total={totalGeneral} />
      </div>
    </div>
  );
}