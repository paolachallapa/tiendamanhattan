"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { obtenerSaldosCierreAnterior } from "./planilla/utils/planillaSnapshot";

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

  const [saldosPrevios, setSaldosPrevios] = useState<{
    efectivoInicial: number;
    qrInicial: number;
    bebidas: number;
    snacks: number;
    helados: number;
    otros: number;
    cajaAnteriorId: number | null;
    planillaId: number | null;
  }>({
    efectivoInicial: 0,
    qrInicial: 0,
    bebidas: 0,
    snacks: 0,
    helados: 0,
    otros: 0,
    cajaAnteriorId: null,
    planillaId: null,
  });

  const [cargandoSaldos, setCargandoSaldos] = useState(true);

  const aplicarSaldosPrevios = (datos: typeof saldosPrevios) => {
    setIniciales({
      bebidas: String(datos.bebidas || 0),
      snacks: String(datos.snacks || 0),
      helados: String(datos.helados || 0),
      otros: String(datos.otros || 0),
    });
  };

  useEffect(() => {
    let activo = true;

    const cargarSaldosPrevios = async () => {
      setCargandoSaldos(true);
      const saldos = await obtenerSaldosCierreAnterior(supabase);

      if (!activo) return;

      setSaldosPrevios(saldos);
      aplicarSaldosPrevios(saldos);
      setCargandoSaldos(false);
    };

    cargarSaldosPrevios();

    return () => {
      activo = false;
    };
  }, []);

  const totalCategorias =
    (Number(iniciales.bebidas) || 0) +
    (Number(iniciales.snacks) || 0) +
    (Number(iniciales.helados) || 0) +
    (Number(iniciales.otros) || 0);

  const handleConfirmar = () => {
    onAbrir({
      bebidas: Number(iniciales.bebidas) || 0,
      snacks: Number(iniciales.snacks) || 0,
      helados: Number(iniciales.helados) || 0,
      otros: Number(iniciales.otros) || 0,
      efectivoInicial: saldosPrevios.efectivoInicial,
      qrInicial: saldosPrevios.qrInicial,
      cajaAnteriorId: saldosPrevios.cajaAnteriorId,
      planillaId: saldosPrevios.planillaId,
    });
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4 md:p-8 bg-slate-50/60">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
        {/* Cabecera */}
        <div className="px-6 md:px-8 pt-7 pb-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-indigo-300">
              Control de Caja · Apertura de Turno
            </span>
            {saldosPrevios.cajaAnteriorId && (
              <span className="text-[11px] font-bold bg-white/10 px-3 py-1 rounded-full text-slate-200">
                Traslado de Caja #{saldosPrevios.cajaAnteriorId}
              </span>
            )}
          </div>

          <h1 className="text-2xl md:text-3xl font-black mt-2 tracking-tight">
            Iniciar Caja por Categorías
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Verifica los montos iniciales por categoría antes de abrir el turno.
          </p>

          {/* Resumen del cierre anterior */}
          <div className="grid grid-cols-2 gap-3 mt-5">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3 border border-white/10">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Efectivo cierre anterior
              </p>
              <p className="text-lg font-black text-emerald-300 mt-0.5">
                {cargandoSaldos
                  ? "..."
                  : `Bs ${saldosPrevios.efectivoInicial.toFixed(2)}`}
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3 border border-white/10">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                QR cierre anterior
              </p>
              <p className="text-lg font-black text-sky-300 mt-0.5">
                {cargandoSaldos
                  ? "..."
                  : `Bs ${saldosPrevios.qrInicial.toFixed(2)}`}
              </p>
            </div>
          </div>
        </div>

        {/* Cuerpo del formulario */}
        <div className="p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Montos iniciales por categoría
            </span>

            <div className="flex items-center gap-2">
              {saldosPrevios.cajaAnteriorId && (
                <button
                  type="button"
                  onClick={() => aplicarSaldosPrevios(saldosPrevios)}
                  disabled={cargando || cargandoSaldos}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 px-2.5 py-1 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
                >
                  Restaurar cierre anterior
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setIniciales({
                    bebidas: "0",
                    snacks: "0",
                    helados: "0",
                    otros: "0",
                  })
                }
                disabled={cargando || cargandoSaldos}
                className="text-xs font-bold text-slate-500 hover:text-slate-700 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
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
                    disabled={cargando || cargandoSaldos}
                    className="w-full bg-transparent text-base font-extrabold text-slate-900 focus:outline-none"
                    placeholder="0.00"
                    value={iniciales[cat.key]}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onChange={(e) =>
                      setIniciales({ ...iniciales, [cat.key]: e.target.value })
                    }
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
                Efectivo ant.: Bs {saldosPrevios.efectivoInicial.toFixed(2)} · QR
                ant.: Bs {saldosPrevios.qrInicial.toFixed(2)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleConfirmar}
              disabled={cargando || cargandoSaldos}
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-black text-sm shadow-lg shadow-indigo-600/25 disabled:opacity-60 transition-all cursor-pointer"
            >
              {cargando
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