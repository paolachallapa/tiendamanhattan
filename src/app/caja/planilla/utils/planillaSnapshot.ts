import { MontoCategoria, PlanillaSnapshot } from "../types";

export const CATEGORIAS_BASE = ["Bebidas", "Snacks", "Helados", "Otros"];

function canonizarNombreCategoria(raw: any): {
  key: string;
  label: string;
  esBase: boolean;
} {
  const limpio = String(raw || "Otros").trim();
  const lower = limpio.toLowerCase();

  if (lower === "vitrina" || lower === "otros") {
    return { key: "otros", label: "Otros", esBase: true };
  }
  if (lower === "bebidas") {
    return { key: "bebidas", label: "Bebidas", esBase: true };
  }
  if (lower === "snacks") {
    return { key: "snacks", label: "Snacks", esBase: true };
  }
  if (lower === "helados") {
    return { key: "helados", label: "Helados", esBase: true };
  }

  return {
    key: lower,
    label: limpio.charAt(0).toUpperCase() + limpio.slice(1),
    esBase: false,
  };
}

export function normalizarCategorias(
  rawList: any[],
  turnosPendientes: any[] = []
): MontoCategoria[] {
  const mapa = new Map<string, MontoCategoria>();

  for (const cat of CATEGORIAS_BASE) {
    mapa.set(cat.toLowerCase(), {
      categoria: cat,
      efectivo: 0,
      qr: 0,
      total: 0,
    });
  }

  const acumular = (item: any) => {
    const { key, label } = canonizarNombreCategoria(item?.categoria);
    const actual = mapa.get(key) || {
      categoria: label,
      efectivo: 0,
      qr: 0,
      total: 0,
    };

    const ef = Number(item?.efectivo) || 0;
    const qr = Number(item?.qr) || 0;
    const tot =
      item?.total !== undefined && item?.total !== null
        ? Number(item.total) || 0
        : ef + qr;

    mapa.set(key, {
      categoria: actual.categoria,
      efectivo: Number((actual.efectivo + ef).toFixed(2)),
      qr: Number((actual.qr + qr).toFixed(2)),
      total: Number((actual.total + tot).toFixed(2)),
    });
  };

  if (Array.isArray(rawList) && rawList.length > 0) {
    rawList.forEach(acumular);
    return Array.from(mapa.values());
  }

  for (const turno of turnosPendientes) {
    const catsTurno = Array.isArray(turno?.categorias)
      ? turno.categorias
      : Array.isArray(turno?.caja_categorias_cierre)
      ? turno.caja_categorias_cierre
      : [];
    catsTurno.forEach(acumular);
  }

  return Array.from(mapa.values());
}

export function construirSnapshot(params: {
  planillaId?: number | string;
  fechaInicio: string;
  fechaFin?: string;
  observaciones?: string;
  resumenUsuarios: any[];
  turnosPendientes: any[];
  categorias: MontoCategoria[];
}): PlanillaSnapshot {
  const {
    planillaId,
    fechaInicio,
    fechaFin,
    observaciones = "",
    resumenUsuarios,
    turnosPendientes,
    categorias,
  } = params;

  const categoriasLimpias = normalizarCategorias(categorias);

  const usuariosFormateados = (resumenUsuarios || []).map((u: any) => {
    const turnosCant = Number(u.cantidad_turnos) || 0;
    const pagoTurno = Number(u.pago_por_turno) || 0;
    const bonos = Number(u.bonos) || 0;
    const descuentos = Number(u.descuentos) || 0;
    const neto = turnosCant * pagoTurno + bonos - descuentos;

    return {
      usuario_id: String(u.usuario_id),
      nombre: String(u.nombre || "Usuario"),
      cantidad_turnos: turnosCant,
      total_ventas: Number(u.total_ventas) || 0,
      total_efectivo: Number(u.total_efectivo) || 0,
      total_qr: Number(u.total_qr) || 0,
      total_compras: Number(u.total_compras) || 0,
      diferencia_caja: Number(u.diferencia_caja) || 0,
      pago_por_turno: pagoTurno,
      bonos,
      descuentos,
      neto,
      turnos: Array.isArray(u.turnos)
        ? u.turnos.map((t: any) => ({
            id: t.id,
            fecha_apertura: t.fecha_apertura,
            fecha_cierre: t.fecha_cierre,
            ventas: Number(t.resumenTurno?.ventas ?? t.ventas) || 0,
            efectivo: Number(t.total_efectivo ?? t.efectivo) || 0,
            qr: Number(t.total_qr ?? t.qr) || 0,
            esperado: Number(t.resumenTurno?.esperado ?? t.esperado) || 0,
            declarado: Number(t.resumenTurno?.declarado ?? t.declarado) || 0,
            diferencia: Number(t.resumenTurno?.diferencia ?? t.diferencia) || 0,
          }))
        : [],
    };
  });

  const totalVentas = usuariosFormateados.reduce(
    (acc, u) => acc + u.total_ventas,
    0
  );
  const totalEfectivo = usuariosFormateados.reduce(
    (acc, u) => acc + u.total_efectivo,
    0
  );
  const totalQr = usuariosFormateados.reduce((acc, u) => acc + u.total_qr, 0);
  const totalCompras = usuariosFormateados.reduce(
    (acc, u) => acc + u.total_compras,
    0
  );
  const totalDiferencias = usuariosFormateados.reduce(
    (acc, u) => acc + u.diferencia_caja,
    0
  );
  const totalPagadoPersonal = usuariosFormateados.reduce(
    (acc, u) => acc + u.neto,
    0
  );

  return {
    planillaId,
    fechaInicio,
    fechaFin: fechaFin || new Date().toISOString(),
    fechaCierre: new Date().toISOString(),
    observacionesLimpias: observaciones,
    totalTurnos: turnosPendientes.length,
    totalVentas,
    totalEfectivo,
    totalQr,
    totalCompras,
    totalDiferencias,
    totalPagadoPersonal,
    categorias: categoriasLimpias,
    usuarios: usuariosFormateados,
  };
}

export function guardarSnapshotLocal(snapshot: PlanillaSnapshot) {
  if (typeof window === "undefined") return;
  try {
    if (snapshot.planillaId !== undefined && snapshot.planillaId !== null) {
      localStorage.setItem(
        `planilla_detalle_${snapshot.planillaId}`,
        JSON.stringify(snapshot)
      );
    }
    localStorage.setItem("planilla_ultimo_cierre", JSON.stringify(snapshot));
  } catch {
    // Ignorar errores de cuota de almacenamiento
  }
}

export function obtenerSnapshotPlanilla(
  planilla: any,
  fallbackUsuarios: any[] = [],
  fallbackCategorias: MontoCategoria[] = []
): PlanillaSnapshot {
  // 1. Snapshot persistido en la columna jsonb de Supabase
  if (planilla?.snapshot && typeof planilla.snapshot === "object") {
    const snapDb = planilla.snapshot as PlanillaSnapshot;
    return {
      ...snapDb,
      planillaId: snapDb.planillaId ?? planilla?.id,
      categorias: normalizarCategorias(snapDb.categorias || fallbackCategorias),
    };
  }

  // 2. Respaldo en localStorage
  if (typeof window !== "undefined" && planilla?.id) {
    const guardado = localStorage.getItem(`planilla_detalle_${planilla.id}`);
    if (guardado) {
      try {
        const parsed = JSON.parse(guardado);
        return {
          ...parsed,
          categorias: normalizarCategorias(parsed?.categorias || fallbackCategorias),
        };
      } catch {
        // Continuar al fallback
      }
    }
  }

  // 3. Extracción de bloque JSON legado en observaciones (si existiera)
  let obsTexto = String(planilla?.observaciones || "");
  let parsedObs: any = null;
  const matchJson = obsTexto.match(
    /\[SNAPSHOT_JSON\]([\s\S]*?)\[\/SNAPSHOT_JSON\]/
  );
  if (matchJson?.[1]) {
    try {
      parsedObs = JSON.parse(matchJson[1]);
      obsTexto = obsTexto.replace(matchJson[0], "").trim();
    } catch {
      // Ignorar si no es JSON válido
    }
  }

  return {
    planillaId: planilla?.id,
    fechaInicio: planilla?.fecha_inicio || new Date().toISOString(),
    fechaFin: planilla?.fecha_fin || new Date().toISOString(),
    fechaCierre:
      planilla?.fecha_cierre || planilla?.fecha_fin || new Date().toISOString(),
    observacionesLimpias: obsTexto,
    totalTurnos: Number(planilla?.total_turnos) || 0,
    totalVentas: Number(planilla?.total_ventas_general) || 0,
    totalEfectivo: Number(planilla?.total_efectivo_general) || 0,
    totalQr: Number(planilla?.total_qr_general) || 0,
    totalCompras: Number(planilla?.total_compras_general) || 0,
    totalDiferencias: Number(planilla?.total_diferencias_caja) || 0,
    totalPagadoPersonal: Number(planilla?.total_pagado_personal) || 0,
    categorias: normalizarCategorias(
      Array.isArray(parsedObs?.categorias) && parsedObs.categorias.length > 0
        ? parsedObs.categorias
        : fallbackCategorias
    ),
    usuarios:
      Array.isArray(parsedObs?.usuarios) && parsedObs.usuarios.length > 0
        ? parsedObs.usuarios
        : fallbackUsuarios,
  };
}

// Consulta el último cierre de caja dentro del ciclo activo (si se indica fechaDesde)
// para trasladar efectivo, QR (sin inflarlo) y categorías al abrir un nuevo turno.
export async function obtenerSaldosCierreAnterior(
  supabaseClient: any,
  fechaDesde?: string | null
) {
  let query = supabaseClient
    .from("caja")
    .select(
      "id, planilla_id, monto_cierre, total_efectivo, total_qr, inicial_bebidas, inicial_snacks, inicial_helados, inicial_otros, fecha_cierre"
    )
    .eq("estado", "cerrada")
    .not("fecha_cierre", "is", null);

  if (fechaDesde) {
    query = query.gte("fecha_cierre", fechaDesde);
  }

  const { data: ultimaCaja } = await query
    .order("fecha_cierre", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!ultimaCaja) {
    return {
      cajaAnteriorId: null,
      planillaId: null,
      efectivoInicial: 0,
      qrInicial: 0,
      bebidas: 0,
      snacks: 0,
      helados: 0,
      otros: 0,
    };
  }

  const { data: catsCierre } = await supabaseClient
    .from("caja_categorias_cierre")
    .select("categoria, efectivo, qr, total")
    .eq("caja_id", ultimaCaja.id);

  const catsNormalizadas = normalizarCategorias(catsCierre || []);

  // Prioriza el saldo real guardado al cerrar en caja_categorias_cierre;
  // solo usa inicial_* como respaldo si no hay registro en caja_categorias_cierre.
  const montoCategoria = (nombre: string, fallbackColumna: number) => {
    const cat = catsNormalizadas.find(
      (c) => c.categoria.toLowerCase() === nombre.toLowerCase()
    );

    if (cat) {
      const ef = Number(cat.efectivo || 0);
      const qr = Number(cat.qr || 0);
      const tot = Number(cat.total || 0);
      if (ef > 0) return Number(ef.toFixed(2));
      if (tot > 0) return Number(tot.toFixed(2));
      if (qr > 0) return Number(qr.toFixed(2));
      return 0;
    }

    return Number(Number(fallbackColumna || 0).toFixed(2));
  };

  const qrPrevio = Math.max(0, Number(ultimaCaja.total_qr ?? 0));
  const cierreRaw = Math.max(0, Number(ultimaCaja.monto_cierre ?? 0));
  const tieneEfectivoColumna =
    ultimaCaja.total_efectivo !== null && ultimaCaja.total_efectivo !== undefined;

  let efectivoPrevio = tieneEfectivoColumna
    ? Math.max(0, Number(ultimaCaja.total_efectivo))
    : cierreRaw;

  if (!tieneEfectivoColumna && qrPrevio > 0 && cierreRaw >= qrPrevio) {
    efectivoPrevio = Number(Math.max(0, cierreRaw - qrPrevio).toFixed(2));
  } else {
    efectivoPrevio = Number(efectivoPrevio.toFixed(2));
  }

  return {
    cajaAnteriorId: ultimaCaja.id,
    planillaId: ultimaCaja.planilla_id ?? null,
    efectivoInicial: efectivoPrevio,
    qrInicial: Number(qrPrevio.toFixed(2)),
    bebidas: montoCategoria("Bebidas", ultimaCaja.inicial_bebidas),
    snacks: montoCategoria("Snacks", ultimaCaja.inicial_snacks),
    helados: montoCategoria("Helados", ultimaCaja.inicial_helados),
    otros: montoCategoria("Otros", ultimaCaja.inicial_otros),
  };
}