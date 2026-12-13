"use client";

import { PlayCircle } from "lucide-react";

interface Props {
  fechaInicio: string;
  planillaIniciada: boolean;
  cargando?: boolean;
  onChangeFecha: (val: string) => void;
  onIniciar: () => void;
  onReiniciar: () => void;
}

export function InicioPlanillaBar({
  fechaInicio,
  planillaIniciada,
  cargando = false,
  onChangeFecha,
  onIniciar,
  onReiniciar,
}: Props) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-3 flex flex-wrap items-center gap-2.5 shadow-sm">
      <div className="flex flex-col">
        <label className="text-[10px] font-black uppercase text-gray-400">
          Inicio de Planilla
        </label>
        <input
          type="datetime-local"
          value={fechaInicio}
          disabled={cargando || planillaIniciada}
          onChange={(e) => onChangeFecha(e.target.value)}
          className="text-xs font-bold text-gray-800 border border-gray-200 rounded-xl px-2.5 py-1.5 disabled:bg-gray-50 disabled:text-gray-400"
        />
      </div>

      {!planillaIniciada ? (
        <button
          type="button"
          onClick={onIniciar}
          disabled={cargando}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer"
        >
          <PlayCircle size={15} />
          {cargando ? "Iniciando..." : "Iniciar Planilla"}
        </button>
      ) : (
        <div className="flex items-center gap-2">
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-black">
            Planilla iniciada
          </span>
          <button
            type="button"
            onClick={onReiniciar}
            disabled={cargando}
            className="bg-gray-100 hover:bg-gray-200 disabled:opacity-60 text-gray-600 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            Reiniciar
          </button>
        </div>
      )}
    </div>
  );
}