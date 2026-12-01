"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import {
  ArrowLeft,
  PlusCircle,
  Wallet,
  ClipboardList,
  ArrowUpRight,
  CircleDollarSign,
  Users,
} from "lucide-react";

export default function CreditosDashboard() {
  const [stats, setStats] = useState({ total: 0, activas: 0 });
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      setCargando(true);
      const { data, error } = await supabase
        .from("creditos")
        .select("total_credito")
        .eq("estado", "pendiente");

      if (!error && data) {
        const total = data.reduce(
          (acc, curr) => acc + Number(curr.total_credito || 0),
          0
        );
        setStats({
          total,
          activas: data.length,
        });
      }
      setCargando(false);
    };

    fetchStats();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ENCABEZADO */}
        <header className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
           
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
                Cartera de Clientes
              </span>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 mt-1.5">
                Créditos y Fíos
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Registra nuevos fíos, gestiona abonos o adiciones y revisa el estado de cuentas.
              </p>
            </div>
          </div>

          <Link
            href="/creditos/nuevo"
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-2xl text-xs font-black inline-flex items-center gap-2 shadow-sm transition self-start md:self-auto"
          >
            <PlusCircle size={16} />
            Nuevo Fío
          </Link>
        </header>

        {/* KPIS PRINCIPALES */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-amber-700">
                Total por Cobrar
              </p>
              <p className="text-3xl font-black text-slate-900 mt-1.5">
                {cargando ? "..." : `Bs ${stats.total.toFixed(2)}`}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Suma de créditos en estado pendiente
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-700 flex items-center justify-center shrink-0">
              <CircleDollarSign size={24} />
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-indigo-700">
                Deudas Activas
              </p>
              <p className="text-3xl font-black text-slate-900 mt-1.5">
                {cargando ? "..." : stats.activas}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Registros pendientes de cancelación
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-indigo-50 border border-indigo-200/70 text-indigo-700 flex items-center justify-center shrink-0">
              <Users size={24} />
            </div>
          </div>
        </section>

        {/* ACCIONES DEL MÓDULO */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/creditos/nuevo"
            className="group bg-indigo-600 hover:bg-indigo-700 text-white rounded-3xl p-7 shadow-sm transition flex flex-col justify-between min-h-[210px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-12 w-12 rounded-2xl bg-white/15 flex items-center justify-center">
                <PlusCircle size={24} />
              </div>
              <ArrowUpRight
                size={20}
                className="text-indigo-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
              />
            </div>
            <div className="mt-6">
              <h2 className="text-xl font-black">Registrar Nuevo</h2>
              <p className="text-sm text-indigo-100 mt-1.5 leading-relaxed">
                Crea un nuevo fío detallado agregando uno o varios productos del inventario.
              </p>
            </div>
          </Link>

          <Link
            href="/creditos/lista"
            className="group bg-white hover:border-indigo-300 rounded-3xl p-7 border border-slate-200/80 shadow-sm transition flex flex-col justify-between min-h-[210px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center">
                <Wallet size={24} />
              </div>
              <ArrowUpRight
                size={20}
                className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
              />
            </div>
            <div className="mt-6">
              <h2 className="text-xl font-black text-slate-900">
                Cobros o Adiciones
              </h2>
              <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                Revisa saldos pendientes, suma nuevos consumos o registra pagos parciales y totales.
              </p>
            </div>
          </Link>

          <Link
            href="/creditos/directorio"
            className="group bg-white hover:border-indigo-300 rounded-3xl p-7 border border-slate-200/80 shadow-sm transition flex flex-col justify-between min-h-[210px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-12 w-12 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center">
                <ClipboardList size={24} />
              </div>
              <ArrowUpRight
                size={20}
                className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
              />
            </div>
            <div className="mt-6">
              <h2 className="text-xl font-black text-slate-900">
                Ver Lista de Créditos
              </h2>
              <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                Consulta el historial completo de clientes y filtra entre créditos pendientes y completados.
              </p>
            </div>
          </Link>
        </section>
      </div>
    </div>
  );
}