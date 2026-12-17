import { SupabaseClient } from "@supabase/supabase-js";
import { obtenerSaldosCierreAnterior } from "./planillaSnapshot";

export interface EstadoAperturaCaja {
  planillaAbierta: boolean;
  planillaAbiertaId: number | null;
  fechaInicioPlanilla: string | null;
  tieneCierresEnPlanilla: boolean;
  saldos: {
    efectivoInicial: number;
    qrInicial: number;
    bebidas: number;
    snacks: number;
    helados: number;
    otros: number;
    cajaAnteriorId: number | null;
    planillaId: number | null;
  }; 
}

export const SALDOS_CERO = {
  efectivoInicial: 0,
  qrInicial: 0,
  bebidas: 0,
  snacks: 0,
  helados: 0,
  otros: 0,
  cajaAnteriorId: null as number | null,
  planillaId: null as number | null,
};

export async function obtenerEstadoAperturaDesdeSupabase(
  supabase: SupabaseClient
): Promise<EstadoAperturaCaja> {
  const { data: planillaActiva, error: errPlanilla } = await supabase
    .from("planillas_abiertas")
    .select("id, fecha_inicio, estado")
    .eq("estado", "abierta")
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (errPlanilla || !planillaActiva) {
    return {
      planillaAbierta: false,
      planillaAbiertaId: null,
      fechaInicioPlanilla: null,
      tieneCierresEnPlanilla: false,
      saldos: SALDOS_CERO,
    };
  }

  // Verifica si ya hay turnos cerrados dentro de esta planilla abierta
  const { data: cajasCerradasEnCiclo } = await supabase
    .from("caja")
    .select("id, fecha_cierre")
    .eq("estado", "cerrada")
    .gte("fecha_cierre", planillaActiva.fecha_inicio)
    .order("fecha_cierre", { ascending: false })
    .limit(1);

  const tieneCierresEnPlanilla = (cajasCerradasEnCiclo || []).length > 0;

  if (!tieneCierresEnPlanilla) {
    return {
      planillaAbierta: true,
      planillaAbiertaId: planillaActiva.id,
      fechaInicioPlanilla: planillaActiva.fecha_inicio,
      tieneCierresEnPlanilla: false,
      saldos: SALDOS_CERO,
    };
  }

  const saldosPrevios = await obtenerSaldosCierreAnterior(
    supabase,
    planillaActiva.fecha_inicio
  );

  return {
    planillaAbierta: true,
    planillaAbiertaId: planillaActiva.id,
    fechaInicioPlanilla: planillaActiva.fecha_inicio,
    tieneCierresEnPlanilla: true,
    saldos: saldosPrevios,
  };
}

export async function abrirPlanillaEnSupabase(
  supabase: SupabaseClient,
  usuarioId?: string | null,
  fechaInicio?: string
) {
  const { data: existente } = await supabase
    .from("planillas_abiertas")
    .select("id, fecha_inicio")
    .eq("estado", "abierta")
    .limit(1)
    .maybeSingle();

  if (existente) {
    return existente;
  }

  const { data, error } = await supabase
    .from("planillas_abiertas")
    .insert({
      estado: "abierta",
      fecha_inicio: fechaInicio || new Date().toISOString(),
      abierta_por: usuarioId || null,
    })
    .select("id, fecha_inicio")
    .single();

  if (error) throw error;
  return data;
}

export async function cerrarPlanillaAbiertaEnSupabase(
  supabase: SupabaseClient,
  usuarioId?: string | null
) {
  const { error } = await supabase
    .from("planillas_abiertas")
    .update({
      estado: "cerrada",
      fecha_cierre: new Date().toISOString(),
      cerrado_por: usuarioId || null,
    })
    .eq("estado", "abierta");

  if (error) throw error;
}