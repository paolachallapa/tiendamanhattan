"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import { supabase } from "../../lib/supabase";
import {
  obtenerEstadoAperturaDesdeSupabase,
  SALDOS_CERO,
} from "./planilla/utils/estadoPlanillaSupabase";

export interface InicialesApertura {
  bebidas: string;
  snacks: string;
  helados: string;
  otros: string;
  efectivoInicial?: number;
  qrInicial?: number;
  cajaAnteriorId?: number | null;
  planillaId?: number | null;
}

const CATEGORIAS_CONFIG = [
  {
    key: "bebidas" as const,
    label: "Bebidas",
    hint: "Saldo inicial bebidas",
    accent: "border-sky-100 focus-within:border-sky-400",
    badge: "bg-sky-50 text-sky-700",
  },
  {
    key: "snacks" as const,
    label: "Snacks",
    hint: "Saldo inicial snacks",
    accent: "border-amber-100 focus-within:border-amber-400",
    badge: "bg-amber-50 text-amber-700",
  },
  {
    key: "helados" as const,
    label: "Helados",
    hint: "Saldo inicial helados",
    accent: "border-rose-100 focus-within:border-rose-400",
    badge: "bg-rose-50 text-rose-700",
  },
  {
    key: "otros" as const,
    label: "Otros / Vitrina",
    hint: "Unifica vitrina y otros",
    accent: "border-indigo-100 focus-within:border-indigo-400",
    badge: "bg-indigo-50 text-indigo-700",
  },
];

export default function FormularioApertura({
  onAbrir,
  cargando,
}: {
  onAbrir: (i: any) => void;
  cargando: boolean;
}) {
  const [iniciales, setIniciales] = useState({
    bebidas: "0",
    snacks: "0",
    helados: "0",
    otros: "0",
  });

  const [saldosPrevios, setSaldosPrevios] = useState(SALDOS_CERO);
  const [editadoManualmente, setEditadoManualmente] = useState(false);
  const [planillaAbierta, setPlanillaAbierta] = useState<boolean>(false);
  const [fechaInicioPlanilla, setFechaInicioPlanilla] = useState<string | null>(
    null
  );
  const [cargandoSaldos, setCargandoSaldos] = useState(true);

  const aplicarSaldos = (datos: typeof SALDOS_CERO, esRestauracion = false) => {
    setIniciales({
      bebidas: String(datos.bebidas || 0),
      snacks: String(datos.snacks || 0),
      helados: String(datos.helados || 0),
      otros: String(datos.otros || 0),
    });
    if (esRestauracion) {
      setEditadoManualmente(false);
    }
  };

  useEffect(() => {
    let activo = true;

    const cargarEstado = async () => {
      setCargandoSaldos(true);
      const estado = await obtenerEstadoAperturaDesdeSupabase(supabase);

      if (!activo) return;

      setPlanillaAbierta(estado.planillaAbierta);
      setFechaInicioPlanilla(estado.fechaInicioPlanilla);
      setSaldosPrevios(estado.saldos);
      aplicarSaldos(estado.saldos, true);
      setCargandoSaldos(false);
    };

    cargarEstado();

    return () => {
      activo = false;
    };
  }, []);

  const bebidasNum = Number(iniciales.bebidas) || 0;
  const snacksNum = Number(iniciales.snacks) || 0;
  const heladosNum = Number(iniciales.helados) || 0;
  const otrosNum = Number(iniciales.otros) || 0;

  const totalCategorias = useMemo(
    () => Number((bebidasNum + snacksNum + heladosNum + otrosNum).toFixed(2)),
    [bebidasNum, snacksNum, heladosNum, otrosNum]
  );

  const bloqueadoPorPlanilla = !planillaAbierta;

  const handleConfirmar = () => {
    if (bloqueadoPorPlanilla) return;

    const qrInicialCalculado = editadoManualmente
      ? 0
      : Math.max(0, Number(saldosPrevios.qrInicial) || 0);

    const efectivoInicialCalculado = editadoManualmente
      ? totalCategorias
      : Math.max(0, Number(saldosPrevios.efectivoInicial) || 0);

    onAbrir({
      bebidas: bebidasNum,
      snacks: snacksNum,
      helados: heladosNum,
      otros: otrosNum,
      efectivoInicial: efectivoInicialCalculado,
      qrInicial: qrInicialCalculado,
      cajaAnteriorId: saldosPrevios.cajaAnteriorId,
      planillaId: saldosPrevios.planillaId,
    });
  };

  const efectivoMostrado = editadoManualmente
    ? totalCategorias
    : Math.max(0, Number(saldosPrevios.efectivoInicial) || 0);
  const qrMostrado = editadoManualmente
    ? 0
    : Math.max(0, Number(saldosPrevios.qrInicial) || 0);

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4 md:p-8 bg-slate-50/60">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
        {/* Cabecera */}
        <div className="px-6 md:px-8 pt-7 pb-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-indigo-300">
              Control de Caja · Apertura de Turno
            </span>

            <div className="flex items-center gap-2">
              {planillaAbierta ? (
                <span className="text-[11px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 px-3 py-1 rounded-full">
                  Planilla abierta
                </span>
              ) : (
                <span className="text-[11px] font-bold bg-rose-500/20 text-rose-200 border border-rose-400/30 px-3 py-1 rounded-full">
                  Sin planilla abierta
                </span>
              )}

              <Link
                href="/caja/planilla"
                className="text-[11px] font-bold bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-300/35 px-3 py-1 rounded-full inline-flex items-center gap-1.5 transition"
              >
                <FileSpreadsheet size={13} />
                Planilla
              </Link>
            </div>
          </div>

          <h1 className="text-2xl md:text-3xl font-black mt-2 tracking-tight">
            Iniciar Caja por Categorías
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {planillaAbierta
              ? `Planilla activa desde ${
                  fechaInicioPlanilla
                    ? new Date(fechaInicioPlanilla).toLocaleString()
                    : "el inicio del ciclo"
                }. Si es el inicio de planilla, parte en Bs 0.00.`
              : "No hay una planilla abierta en Supabase. Abre una planilla para habilitar la apertura de caja."}
          </p>

          {/* Resumen del saldo inicial */}
          <div className="grid grid-cols-2 gap-3 mt-5">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3 border border-white/10">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Efectivo inicial
              </p>
              <p className="text-lg font-black text-emerald-300 mt-0.5">
                {cargandoSaldos ? "..." : `Bs ${efectivoMostrado.toFixed(2)}`}
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3 border border-white/10">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                QR inicial
              </p>
              <p className="text-lg font-black text-sky-300 mt-0.5">
                {cargandoSaldos ? "..." : `Bs ${qrMostrado.toFixed(2)}`}
              </p>
            </div>
          </div>
        </div>

        {/* Cuerpo del formulario */}
        <div className="p-6 md:p-8 space-y-6">
          {bloqueadoPorPlanilla && !cargandoSaldos && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <span>
                No hay una planilla abierta en la base de datos. Abre una
                planilla antes de iniciar un turno de caja.
              </span>
              <Link
                href="/caja/planilla"
                className="shrink-0 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs inline-flex items-center gap-1.5 transition self-start sm:self-auto"
              >
                <FileSpreadsheet size={14} />
                Ir a Planilla
              </Link>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Montos iniciales por categoría
            </span>

            <div className="flex items-center gap-2">
              {saldosPrevios.cajaAnteriorId && planillaAbierta && (
                <button
                  type="button"
                  onClick={() => aplicarSaldos(saldosPrevios, true)}
                  disabled={cargando || cargandoSaldos || bloqueadoPorPlanilla}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 px-2.5 py-1 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Restaurar cierre anterior
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIniciales({
                    bebidas: "0",
                    snacks: "0",
                    helados: "0",
                    otros: "0",
                  });
                  setEditadoManualmente(true);
                }}
                disabled={cargando || cargandoSaldos || bloqueadoPorPlanilla}
                className="text-xs font-bold text-slate-500 hover:text-slate-700 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                Limpiar en 0
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {CATEGORIAS_CONFIG.map((cat) => (
              <div
                key={cat.key}
                className={`rounded-2xl border-2 bg-slate-50/70 p-4 transition-all ${cat.accent}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor={`input-${cat.key}`}
                    className="text-xs font-black uppercase tracking-wide text-slate-800"
                  >
                    {cat.label}
                  </label>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cat.badge}`}
                  >
                    {cat.hint}
                  </span>
                </div>

                <div className="flex items-center bg-white border border-slate-200 rounded-xl px-3 py-2.5 shadow-2xs">
                  <span className="text-xs font-black text-slate-400 mr-2 select-none">
                    Bs
                  </span>
                  <input
                    id={`input-${cat.key}`}
                    type="number"
                    step="0.01"
                    min="0"
                    disabled={cargando || cargandoSaldos || bloqueadoPorPlanilla}
                    className="w-full bg-transparent text-base font-extrabold text-slate-900 focus:outline-none disabled:text-slate-400"
                    placeholder="0.00"
                    value={iniciales[cat.key]}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onChange={(e) => {
                      setIniciales({ ...iniciales, [cat.key]: e.target.value });
                      setEditadoManualmente(true);
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Barra de total y acción */}
          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total saldos en categorías
              </p>
              <p className="text-2xl font-black text-slate-900">
                Bs {totalCategorias.toFixed(2)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Efectivo ini.: Bs {efectivoMostrado.toFixed(2)} · QR ini.: Bs{" "}
                {qrMostrado.toFixed(2)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleConfirmar}
              disabled={cargando || cargandoSaldos || bloqueadoPorPlanilla}
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-black text-sm shadow-lg shadow-indigo-600/25 disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              {bloqueadoPorPlanilla
                ? "Planilla cerrada (no disponible)"
                : cargando
                ? "Abriendo turno..."
                : cargandoSaldos
                ? "Cargando saldos..."
                : "Confirmar Apertura"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}