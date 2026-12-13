import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { MontoCategoria, PlanillaSnapshot } from "../types";

export type ModoPdfPlanilla = "descargar" | "visualizar";

export interface ItemInventarioPlanillaPdf {
  producto_id?: number;
  nombre: string;
  categoria?: string;
  vendidos?: number;
  comprados?: number;
  stockInicialEst?: number;
  stockActual: number;
  stockMinimo?: number;
  estado?: "SIN STOCK" | "STOCK BAJO" | "OK" | string;
}

export type PlanillaSnapshotPdf = PlanillaSnapshot & {
  inventario?: ItemInventarioPlanillaPdf[];
  cerradoPorNombre?: string;
};

function consolidarCategoriasConVitrina(
  categorias: MontoCategoria[] = []
): MontoCategoria[] {
  const baseOrden = ["Bebidas", "Snacks", "Helados", "Otros"];
  const mapa = new Map<string, MontoCategoria>();

  for (const nombre of baseOrden) {
    mapa.set(nombre, {
      categoria: nombre,
      efectivo: 0,
      qr: 0,
      total: 0,
    });
  }

  for (const item of categorias) {
    const rawCat = String(item.categoria || "Otros").trim();
    const esVitrinaOOtros =
      rawCat.toLowerCase() === "vitrina" || rawCat.toLowerCase() === "otros";
    const clave = esVitrinaOOtros
      ? "Otros"
      : baseOrden.find((b) => b.toLowerCase() === rawCat.toLowerCase()) ||
        rawCat;

    const actual = mapa.get(clave) || {
      categoria: clave,
      efectivo: 0,
      qr: 0,
      total: 0,
    };

    const ef = Number(item.efectivo || 0);
    const qr = Number(item.qr || 0);
    const tot = Number(item.total ?? ef + qr);

    mapa.set(clave, {
      categoria: clave,
      efectivo: actual.efectivo + ef,
      qr: actual.qr + qr,
      total: actual.total + tot,
    });
  }

  return Array.from(mapa.values());
}

function formatoFecha(valor?: string): string {
  if (!valor) return "—";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return String(valor);
  return d.toLocaleString();
}

function formatoFechaCorta(valor?: string): string {
  const d = valor ? new Date(valor) : new Date();
  const fechaValida = Number.isNaN(d.getTime()) ? new Date() : d;
  const dia = String(fechaValida.getDate()).padStart(2, "0");
  const mes = String(fechaValida.getMonth() + 1).padStart(2, "0");
  const anio = fechaValida.getFullYear();
  return `${dia}/${mes}/${anio}`;
}

export function generarPdfPlanillaCierre(
  snapshot: PlanillaSnapshotPdf,
  modo: ModoPdfPlanilla = "visualizar"
) {
  if (!snapshot) return;

  const doc = new jsPDF("l", "mm", "letter");
  const fechaCierreRef = snapshot.fechaCierre || snapshot.fechaFin;
  const fechaCierreTexto = formatoFechaCorta(fechaCierreRef);
  const tituloPlanilla = `PLANILLA ${fechaCierreTexto}`;
  const responsableCierre =
    snapshot.cerradoPorNombre ||
    (snapshot as any).cerrado_por_nombre ||
    (snapshot as any).usuarios?.nombre ||
    "";

  doc.setFontSize(14);
  doc.text(tituloPlanilla, 139.5, 15, { align: "center" });

  doc.setFontSize(9);
  doc.text(`Fecha de Inicio: ${formatoFecha(snapshot.fechaInicio)}`, 14, 22);
  doc.text(`Fecha de Cierre: ${formatoFecha(fechaCierreRef)}`, 14, 27);
  if (responsableCierre) {
    doc.text(`Cerrado por: ${responsableCierre}`, 140, 27);
  }
  doc.text(
    `Turnos Cerrados: ${Number(snapshot.totalTurnos || 0)}   |   Total Planilla: Bs ${Number(snapshot.totalPagadoPersonal || 0).toFixed(2)}`,
    14,
    32
  );
  doc.text(
    `Ventas Totales: Bs ${Number(snapshot.totalVentas || 0).toFixed(2)}   |   Efectivo: Bs ${Number(snapshot.totalEfectivo || 0).toFixed(2)}   |   QR: Bs ${Number(snapshot.totalQr || 0).toFixed(2)}   |   Descuadre: Bs ${Number(snapshot.totalDiferencias || 0).toFixed(2)}`,
    14,
    37
  );

  const categoriasConsolidadas = consolidarCategoriasConVitrina(
    snapshot.categorias || []
  );

  autoTable(doc, {
    startY: 42,
    head: [["Categoría", "Efectivo", "QR", "Total"]],
    body: categoriasConsolidadas.map((c) => [
      c.categoria,
      `Bs ${Number(c.efectivo || 0).toFixed(2)}`,
      `Bs ${Number(c.qr || 0).toFixed(2)}`,
      `Bs ${Number(c.total || 0).toFixed(2)}`,
    ]),
    theme: "striped",
    headStyles: { fillColor: [30, 41, 59] },
    styles: { fontSize: 8 },
  });

  let currentY = (doc as any).lastAutoTable.finalY + 8;

  doc.setFontSize(10);
  doc.text("Detalle por Usuario:", 14, currentY);
  currentY += 4;

  autoTable(doc, {
    startY: currentY,
    head: [
      [
        "Usuario",
        "Turnos",
        "Ventas",
        "Efectivo",
        "QR",
        "Descuadre",
        "Pago/Turno",
        "Bonos",
        "Descuentos",
        "Neto a Pagar",
      ],
    ],
    body: (snapshot.usuarios || []).map((u) => [
      u.nombre || "Usuario",
      String(Number(u.cantidad_turnos || 0)),
      `Bs ${Number(u.total_ventas || 0).toFixed(2)}`,
      `Bs ${Number(u.total_efectivo || 0).toFixed(2)}`,
      `Bs ${Number(u.total_qr || 0).toFixed(2)}`,
      `Bs ${Number(u.diferencia_caja || 0).toFixed(2)}`,
      `Bs ${Number(u.pago_por_turno || 0).toFixed(2)}`,
      `Bs ${Number(u.bonos || 0).toFixed(2)}`,
      `Bs ${Number(u.descuentos || 0).toFixed(2)}`,
      `Bs ${Number(u.neto || 0).toFixed(2)}`,
    ]),
    theme: "grid",
    headStyles: { fillColor: [79, 70, 229] },
    styles: { fontSize: 8 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  if (snapshot.observacionesLimpias) {
    if (currentY > 175) {
      doc.addPage();
      currentY = 20;
    }
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Observaciones:", 14, currentY);
    doc.setFont("helvetica", "normal");
    doc.text(String(snapshot.observacionesLimpias), 14, currentY + 5, {
      maxWidth: 250,
    });
    currentY = (doc as any).lastAutoTable?.finalY
      ? Math.max(currentY + 14, (doc as any).lastAutoTable.finalY + 10)
      : currentY + 14;
  }

  const inventario = Array.isArray(snapshot.inventario)
    ? snapshot.inventario
    : [];

  if (inventario.length > 0) {
    if (currentY > 155) {
      doc.addPage();
      currentY = 20;
    }

    const sinStock = inventario.filter(
      (p) => Number(p.stockActual ?? 0) <= 0
    );

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(
      `Reporte de Inventario (${sinStock.length} producto(s) sin stock):`,
      14,
      currentY
    );
    currentY += 4;

    autoTable(doc, {
      startY: currentY,
      head: [
        [
          "Producto",
          "Categoría",
          "Vendidos",
          "Compras",
          "Inicial Est.",
          "Stock Actual",
          "Estado",
        ],
      ],
      body: inventario.map((p) => {
        const actual = Number(p.stockActual ?? 0);
        const vendidos = Number(p.vendidos ?? 0);
        const comprados = Number(p.comprados ?? 0);
        const inicial =
          p.stockInicialEst !== undefined
            ? Number(p.stockInicialEst)
            : Math.max(0, actual + vendidos - comprados);
        const minimo = Number(p.stockMinimo ?? 5);

        let estado = p.estado || "OK";
        if (!p.estado) {
          if (actual <= 0) estado = "SIN STOCK";
          else if (minimo > 0 && actual <= minimo) estado = "STOCK BAJO";
        }

        return [
          p.nombre || "Producto",
          p.categoria || "Otros",
          String(vendidos),
          String(comprados),
          String(inicial),
          String(actual),
          estado,
        ];
      }),
      theme: "grid",
      headStyles: { fillColor: [15, 118, 110] },
      styles: { fontSize: 8 },
    });

    currentY = (doc as any).lastAutoTable.finalY + 12;
  }

  // Bloque de firma del responsable que finalizó la planilla
  if (currentY > 168) {
    doc.addPage();
    currentY = 35;
  } else {
    currentY = Math.max(currentY + 14, 165);
  }

  const firmaX1 = 95;
  const firmaX2 = 185;

  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.4);
  doc.line(firmaX1, currentY, firmaX2, currentY);

  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text("Firma del Responsable de Cierre", (firmaX1 + firmaX2) / 2, currentY + 5, {
    align: "center",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const textoResponsable = responsableCierre
    ? `Responsable: ${responsableCierre}`
    : "Responsable: ___________________________";
  doc.text(textoResponsable, (firmaX1 + firmaX2) / 2, currentY + 10, {
    align: "center",
  });

  doc.setTextColor(0, 0, 0);

  const fechaArchivo = fechaCierreTexto.replace(/\//g, "-");
  const nombreArchivo = `PLANILLA_${fechaArchivo}.pdf`;

  if (modo === "descargar") {
    doc.save(nombreArchivo);
  } else {
    const pdfBlob = doc.output("blob");
    const pdfUrl = URL.createObjectURL(pdfBlob);
    window.open(pdfUrl, "_blank");
  }
}