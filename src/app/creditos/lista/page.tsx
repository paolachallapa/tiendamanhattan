"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  PlusCircle,
  Wallet,
  Users,
  Calendar,
} from "lucide-react";

export default function CreditosListaPage() {
  const [clientes, setClientes] = useState<Record<string, any>>({});
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const fetchCreditos = async () => {
      setCargando(true);

      let tieneCantidadCobrada = true;
      const { error: probeError } = await supabase
        .from("detalle_creditos")
        .select("cantidad_cobrada")
        .limit(1);
      if (probeError) {
        tieneCantidadCobrada = false;
      }

      const selectQuery = tieneCantidadCobrada
        ? `
          id,
          nombre_cliente,
          total_credito,
          estado,
          fecha_inicio,
          usuarios(nombre),
          detalle_creditos(
            id,
            cantidad,
            cantidad_cobrada,
            precio_unitario,
            productos(nombre)
          )
        `
        : `
          id,
          nombre_cliente,
          total_credito,
          estado,
          fecha_inicio,
          usuarios(nombre),
          detalle_creditos(
            id,
            cantidad,
            precio_unitario,
            productos(nombre)
          )
        `;

      const { data, error } = await supabase
        .from("creditos")
        .select(selectQuery)
        .in("estado", ["pendiente", "abonado"])
        .order("fecha_inicio", { ascending: true });

      if (!error && data) {
        const agrupado = data.reduce((acc: Record<string, any>, curr: any) => {
          const nombreOriginal = String(
            curr.nombre_cliente || "Sin nombre"
          ).trim();
          const claveCliente = nombreOriginal.toLowerCase();

          const detallesPendientes = (curr.detalle_creditos || [])
            .map((d: any) => {
              const cantTotal = Number(d.cantidad || 0);
              const cantCobrada = tieneCantidadCobrada
                ? Number(d.cantidad_cobrada || 0)
                : 0;
              const cantPendiente = Math.max(0, cantTotal - cantCobrada);
              const unit = Number(d.precio_unitario || 0);
              return {
                ...d,
                cantidadPendiente: cantPendiente,
                precioUnitario: unit,
                subtotalPendiente: Number((cantPendiente * unit).toFixed(2)),
              };
            })
            .filter(
              (d: any) => d.cantidadPendiente > 0 && d.subtotalPendiente > 0.009
            );

          const saldoCredito =
            detallesPendientes.length > 0
              ? Number(
                  detallesPendientes
                    .reduce((s: number, d: any) => s + d.subtotalPendiente, 0)
                    .toFixed(2)
                )
              : (curr.detalle_creditos || []).length === 0
              ? Number(curr.total_credito || 0)
              : 0;

          if (saldoCredito > 0.009) {
            if (!acc[claveCliente]) {
              acc[claveCliente] = {
                nombreVisible: nombreOriginal,
                total: 0,
                responsable: curr.usuarios?.nombre || "N/A",
                prestamos: [],
              };
            }

            acc[claveCliente].total = Number(
              (acc[claveCliente].total + saldoCredito).toFixed(2)
            );
            if (curr.usuarios?.nombre) {
              acc[claveCliente].responsable = curr.usuarios.nombre;
            }
            acc[claveCliente].prestamos.push({
              id: curr.id,
              fecha: curr.fecha_inicio,
              saldoCredito,
              detalles: detallesPendientes,
            });
          }

          return acc;
        }, {});

        setClientes(agrupado);
      }
      setCargando(false);
    };

    fetchCreditos();
  }, []);

  const listaClientes = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return Object.values(clientes)
      .filter((info: any) => {
        if (!Array.isArray(info.prestamos) || info.prestamos.length === 0) {
          return false;
        }
        if (Number(info.total || 0) <= 0.009) {
          return false;
        }
        if (!q) return true;
        const nombre = String(info.nombreVisible || "").toLowerCase();
        const resp = String(info.responsable || "").toLowerCase();
        return nombre.includes(q) || resp.includes(q);
      })
      .sort((a: any, b: any) =>
        String(a.nombreVisible || "").localeCompare(
          String(b.nombreVisible || ""),
          "es"
        )
      );
  }, [clientes, busqueda]);

  const totalGeneral = useMemo(() => {
    return Number(
      listaClientes
        .reduce((sum: number, info: any) => sum + Number(info.total || 0), 0)
        .toFixed(2)
    );
  }, [listaClientes]);

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/creditos"
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-2xl text-xs font-black inline-flex items-center gap-1.5 transition shrink-0"
            >
              <ArrowLeft size={15} />
              Volver
            </Link>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900">
                Gestión de Créditos
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Detalle de cuentas por cobrar agrupadas por cliente.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-amber-50 border border-amber-200/70 text-amber-800 px-4 py-2 rounded-2xl text-xs font-black">
              Por cobrar: Bs {totalGeneral.toFixed(2)}
            </div>
            <Link
              href="/creditos/nuevo"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-2xl text-xs font-black inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <PlusCircle size={15} />
              Nuevo Fío
            </Link>
          </div>
        </header>

        <section className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search
              size={18}
              className="text-slate-400 absolute left-4 top-1/2 -translate-y-1/2"
            />
            <input
              type="text"
              placeholder="Buscar cliente o responsable..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition"
            />
          </div>

          <div className="inline-flex items-center gap-2 text-xs font-black text-slate-600 bg-slate-100 px-4 py-2.5 rounded-2xl shrink-0">
            <Users size={15} className="text-indigo-600" />
            <span>{listaClientes.length} clientes</span>
          </div>
        </section>

        {cargando ? (
          <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-sm text-center text-sm font-bold text-slate-400">
            Cargando créditos pendientes...
          </div>
        ) : listaClientes.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-sm text-center text-sm font-bold text-slate-400">
            No hay créditos pendientes que coincidan con la búsqueda.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listaClientes.map((info: any) => {
              const nombre = info.nombreVisible;
              return (
                <article
                  key={nombre.toLowerCase()}
                  className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 pb-4 mb-4 border-b border-slate-100">
                      <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                        {nombre}
                      </h2>
                      <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 shrink-0">
                        {info.prestamos.length}{" "}
                        {info.prestamos.length === 1 ? "fío" : "fíos"}
                      </span>
                    </div>

                    <div className="space-y-3 mb-5 max-h-60 overflow-y-auto pr-1">
                      {info.prestamos.map((p: any, i: number) => (
                        <div
                          key={p.id ?? i}
                          className="bg-slate-50/90 border border-slate-200/60 p-3.5 rounded-2xl text-xs space-y-1.5"
                        >
                          <p className="font-black text-slate-500 flex items-center gap-1.5">
                            <Calendar size={13} className="text-slate-400" />
                            {p.fecha
                              ? new Date(p.fecha).toLocaleDateString("es-BO")
                              : "Sin fecha"}
                          </p>
                          {(p.detalles || []).length > 0 ? (
                            p.detalles.map((d: any, di: number) => (
                              <div
                                key={d.id ?? di}
                                className="flex justify-between items-center text-slate-700 pt-1 border-t border-slate-200/50 first:border-t-0 first:pt-0"
                              >
                                <span className="font-semibold">
                                  {d.cantidadPendiente}×{" "}
                                  {d.productos?.nombre || "Producto"}
                                </span>
                                <span className="font-black text-slate-900">
                                  Bs {Number(d.subtotalPendiente || 0).toFixed(2)}
                                </span>
                              </div>
                            ))
                          ) : (
                            <div className="flex justify-between items-center text-slate-700">
                              <span className="font-semibold">
                                Crédito #{p.id}
                              </span>
                              <span className="font-black text-slate-900">
                                Bs {Number(p.saldoCredito || 0).toFixed(2)}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Total Acumulado
                    </p>
                    <p className="text-3xl font-black text-slate-900 mt-0.5">
                      Bs {Number(info.total || 0).toFixed(2)}
                    </p>
                    <p className="text-[11px] text-slate-400 uppercase font-bold mt-2">
                      Último responsable:{" "}
                      <span className="text-slate-600">{info.responsable}</span>
                    </p>

                    <div className="flex gap-2.5 mt-5">
                      <Link
                        href={`/creditos/cobrar?cliente=${encodeURIComponent(
                          nombre
                        )}`}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-center text-white text-xs font-black py-3 px-3 rounded-2xl inline-flex items-center justify-center gap-1.5 shadow-sm transition"
                      >
                        <Wallet size={14} />
                        Cobrar
                      </Link>
                      <Link
                        href={`/creditos/nuevo?cliente=${encodeURIComponent(
                          nombre
                        )}`}
                        className="flex-1 bg-slate-100 hover:bg-slate-200 text-center text-slate-800 text-xs font-black py-3 px-3 rounded-2xl inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <PlusCircle size={14} />
                        + Fiar
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}