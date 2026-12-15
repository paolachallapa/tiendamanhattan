export interface CajaHistorialRow {
  id: number;
  responsable_id?: string | null;
  monto_apertura: number;
  qr_inicial?: number | null;
  monto_cierre?: number | null;
  fecha_apertura?: string | null;
  fecha_cierre?: string | null;
  estado?: string | null;
  inicial_bebidas?: number | null;
  inicial_snacks?: number | null;
  inicial_helados?: number | null;
  inicial_otros?: number | null;
  total_efectivo?: number | null;
  total_qr?: number | null;
  planilla_id?: number | null;
  usuarios?: { nombre?: string | null };
}

export interface DetalleCategoriaCaja {
  id: string;
  caja_id?: number | null;
  categoria: string;
  efectivo?: number | null;
  qr?: number | null;
  total?: number | null;
}

export type MetodoPagoDetalle = "Efectivo" | "QR" | "Mixto";

export interface ProductoVendidoTurno {
  nombre: string;
  categoria: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  efectivo: number;
  qr: number;
  metodoPago: MetodoPagoDetalle;
}

export interface ResumenOperacionesTurno {
  totalVentas: number;
  cantidadVentas: number;
  totalCompras: number;
  cantidadCompras: number;
  totalCreditosCobrados: number;
  cantidadPagosCredito: number;
  efectivoGeneradoTurno: number;
  qrGeneradoTurno: number;
  productosVendidos: ProductoVendidoTurno[];
}

export const RESUMEN_VACIO: ResumenOperacionesTurno = {
  totalVentas: 0,
  cantidadVentas: 0,
  totalCompras: 0,
  cantidadCompras: 0,
  totalCreditosCobrados: 0,
  cantidadPagosCredito: 0,
  efectivoGeneradoTurno: 0,
  qrGeneradoTurno: 0,
  productosVendidos: [],
};

export function formatearFechaArchivo(fechaIso?: string | null): string {
  const base = fechaIso ? new Date(fechaIso) : new Date();
  if (Number.isNaN(base.getTime())) return "00-00-0000";
  const dd = String(base.getDate()).padStart(2, "0");
  const mm = String(base.getMonth() + 1).padStart(2, "0");
  const yyyy = base.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function formatearFechaTitulo(fechaIso?: string | null): string {
  const base = fechaIso ? new Date(fechaIso) : new Date();
  if (Number.isNaN(base.getTime())) return "--/--/----";
  const dd = String(base.getDate()).padStart(2, "0");
  const mm = String(base.getMonth() + 1).padStart(2, "0");
  const yyyy = base.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function normalizarNombreCategoria(cat?: string | null): string {
  const limpio = String(cat || "Otros").trim();
  const lower = limpio.toLowerCase();
  if (!limpio || lower === "otros" || lower === "vitrina") return "Otros / Vitrina";
  if (lower === "bebidas") return "Bebidas";
  if (lower === "snacks") return "Snacks";
  if (lower === "helados") return "Helados";
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

export function resolverMetodoPago(efectivo: number, qr: number): MetodoPagoDetalle {
  const tieneEf = efectivo > 0.009;
  const tieneQr = qr > 0.009;
  if (tieneEf && tieneQr) return "Mixto";
  if (tieneQr) return "QR";
  return "Efectivo";
}

export function formatearEtiquetaPago(prod: ProductoVendidoTurno): string {
  if (prod.metodoPago === "Mixto") {
    return `Ambos (Ef: Bs ${prod.efectivo.toFixed(2)} / QR: Bs ${prod.qr.toFixed(2)})`;
  }
  return prod.metodoPago;
}