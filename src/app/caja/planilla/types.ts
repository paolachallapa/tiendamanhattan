export interface MontoCategoria {
  categoria: string;
  efectivo: number;
  qr: number;
  total: number;
}

export interface PlanillaSnapshot {
  planillaId?: number | string;
  fechaInicio: string;
  fechaFin: string;
  fechaCierre: string;
  observacionesLimpias: string;
  totalTurnos: number;
  totalVentas: number;
  totalEfectivo: number;
  totalQr: number;
  totalCompras: number;
  totalDiferencias: number;
  totalPagadoPersonal: number;
  categorias: MontoCategoria[];
  usuarios: Array<{
    usuario_id: string;
    nombre: string;
    cantidad_turnos: number;
    total_ventas: number;
    total_efectivo: number;
    total_qr: number;
    total_compras: number;
    diferencia_caja: number;
    pago_por_turno: number;
    bonos: number;
    descuentos: number;
    neto: number;
    turnos?: Array<{
      id: number | string;
      fecha_apertura: string;
      fecha_cierre?: string | null;
      ventas: number;
      efectivo: number;
      qr: number;
      esperado: number;
      declarado: number;
      diferencia: number;
    }>;
  }>;
}