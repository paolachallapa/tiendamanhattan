import {
  CajaHistorialRow,
  DetalleCategoriaCaja,
  ResumenOperacionesTurno,
  formatearEtiquetaPago,
  formatearFechaArchivo,
  formatearFechaTitulo,
} from "./types";

export interface PdfGeneradoResult {
  url: string;
  nombreArchivo: string;
  descargar: () => void;
}

export async function construirPdfTurno(
  caja: CajaHistorialRow,
  categorias: DetalleCategoriaCaja[],
  resumen: ResumenOperacionesTurno
): Promise<PdfGeneradoResult> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const responsable = caja.usuarios?.nombre || "Desconocido";
  const fechaRef = caja.fecha_cierre || caja.fecha_apertura;
  const fechaTitulo = formatearFechaTitulo(fechaRef);
  const fechaArchivo = formatearFechaArchivo(fechaRef);
  const slugResponsable =
    responsable
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "USUARIO";

  const nombreArchivo = `CIERRE_CAJA_${slugResponsable}_${fechaArchivo}_#${caja.id}.pdf`;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Encabezado
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 86, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("TIENDA MANHATTAN — COMPROBANTE DE CIERRE DE CAJA", 40, 34);

  doc.setFontSize(10.5);
  doc.setTextColor(191, 219, 254);
  doc.text(
    `TURNO #${caja.id} · FECHA ${fechaTitulo} · RESPONSABLE: ${responsable.toUpperCase()}`,
    40,
    55
  );

  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Estado: ${String(caja.estado || "cerrada").toUpperCase()}${
      caja.planilla_id ? ` · Planilla #${caja.planilla_id}` : " · Sin planilla asignada"
    }`,
    40,
    72
  );

  // Resumen de caja
  const montoInicial = Number(caja.monto_apertura || 0);
  const montoEfectivo = Number(caja.total_efectivo || 0);
  const montoQr = Number(caja.total_qr || 0);
  const montoFinal =
    caja.monto_cierre !== null && caja.monto_cierre !== undefined
      ? Number(caja.monto_cierre)
      : montoInicial + montoEfectivo;

  autoTable(doc, {
    startY: 102,
    head: [["Monto Inicial", "Total Efectivo", "Total QR", "Monto Final / Cierre"]],
    body: [
      [
        `Bs ${montoInicial.toFixed(2)}`,
        `Bs ${montoEfectivo.toFixed(2)}`,
        `Bs ${montoQr.toFixed(2)}`,
        `Bs ${montoFinal.toFixed(2)}`,
      ],
    ],
    theme: "grid",
    styles: { fontSize: 10, cellPadding: 7 },
    headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: "bold" },
  });

  // Operaciones del turno
  const yOps = (doc as any).lastAutoTable.finalY + 14;
  autoTable(doc, {
    startY: yOps,
    head: [
      [
        `Ventas (${resumen.cantidadVentas})`,
        `Compras (${resumen.cantidadCompras})`,
        `Créditos Cobrados (${resumen.cantidadPagosCredito})`,
      ],
    ],
    body: [
      [
        `Bs ${resumen.totalVentas.toFixed(2)}`,
        `Bs ${resumen.totalCompras.toFixed(2)}`,
        `Bs ${resumen.totalCreditosCobrados.toFixed(2)}`,
      ],
    ],
    theme: "grid",
    styles: { fontSize: 9.5, cellPadding: 6 },
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: "bold" },
  });

  // Fechas y saldos iniciales por categoría
  const yInfo = (doc as any).lastAutoTable.finalY + 18;
  doc.setTextColor(30, 41, 59);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(
    `Apertura: ${
      caja.fecha_apertura ? new Date(caja.fecha_apertura).toLocaleString() : "-"
    }   |   Cierre: ${
      caja.fecha_cierre ? new Date(caja.fecha_cierre).toLocaleString() : "En curso"
    }`,
    40,
    yInfo
  );
  doc.text(
    `Inicial por categoría — Bebidas: Bs ${Number(
      caja.inicial_bebidas || 0
    ).toFixed(2)} · Snacks: Bs ${Number(caja.inicial_snacks || 0).toFixed(
      2
    )} · Helados: Bs ${Number(caja.inicial_helados || 0).toFixed(
      2
    )} · Otros: Bs ${Number(caja.inicial_otros || 0).toFixed(2)}`,
    40,
    yInfo + 15
  );

  // Desglose por categoría
  const yCats = yInfo + 34;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("DESGLOSE POR CATEGORÍA", 40, yCats);

  if (categorias.length > 0) {
    autoTable(doc, {
      startY: yCats + 8,
      head: [["Categoría", "Efectivo", "QR", "Total"]],
      body: categorias.map((c) => {
        const ef = Number(c.efectivo || 0);
        const qr = Number(c.qr || 0);
        const tot =
          c.total !== null && c.total !== undefined ? Number(c.total) : ef + qr;
        return [
          String(c.categoria || "General").toUpperCase(),
          `Bs ${ef.toFixed(2)}`,
          `Bs ${qr.toFixed(2)}`,
          `Bs ${tot.toFixed(2)}`,
        ];
      }),
      theme: "striped",
      styles: { fontSize: 9, cellPadding: 6 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    });
  } else {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("Sin desglose registrado por categoría para este turno.", 40, yCats + 18);
  }

  // Detalle de productos vendidos con método de pago (Efectivo / QR / Ambos)
  const yProds = ((doc as any).lastAutoTable?.finalY || yCats + 24) + 22;
  doc.setTextColor(30, 41, 59);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("DETALLE DE PRODUCTOS VENDIDOS Y MEDIO DE PAGO", 40, yProds);

  if (resumen.productosVendidos.length > 0) {
    autoTable(doc, {
      startY: yProds + 8,
      head: [["Categoría", "Producto", "Cant.", "Pago", "Subtotal"]],
      body: resumen.productosVendidos.map((p) => [
        p.categoria.toUpperCase(),
        p.nombre,
        String(p.cantidad),
        formatearEtiquetaPago(p),
        `Bs ${p.subtotal.toFixed(2)}`,
      ]),
      theme: "grid",
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [5, 150, 105], textColor: 255, fontStyle: "bold" },
      columnStyles: {
        2: { halign: "center" },
        4: { halign: "right" },
      },
    });
  } else {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("No se registraron productos vendidos en este turno.", 40, yProds + 18);
  }

  // Bloque de firmas
  let yFirmas = ((doc as any).lastAutoTable?.finalY || yProds + 36) + 64;
  const pageHeight = doc.internal.pageSize.getHeight();
  if (yFirmas + 40 > pageHeight) {
    doc.addPage();
    yFirmas = 100;
  }

  doc.setDrawColor(148, 163, 184);
  doc.line(50, yFirmas, 260, yFirmas);
  doc.line(pageWidth - 260, yFirmas, pageWidth - 50, yFirmas);

  doc.setTextColor(51, 65, 85);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(`Responsable: ${responsable}`, 50, yFirmas + 15);
  doc.text("Revisado por Administración", pageWidth - 260, yFirmas + 15);

  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);

  return {
    url,
    nombreArchivo,
    descargar: () => {
      doc.save(nombreArchivo);
    },
  };
}