"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import { useRouter } from "next/navigation";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { AlertTriangle, RefreshCw, Calendar } from "lucide-react";

type RangoTiempo = "dia" | "semana" | "mes" | "anio" | "personalizado";

interface ProductoRow {
  id: number;
  nombre: string;
  categoria: string | null;
  stock_actual: number;
  stock_minimo: number;
  precio_venta: number;
  precio_compra: number;
  proveedores?: {
    nombre: string;
    telefono: string | null;
  } | null;
}

interface VentaPeriodoRpcRow {
  venta_id: number;
  fecha: string;
  total: number;
  monto_efectivo: number;
  monto_qr: number;
  producto_id: number | null;
  producto_nombre: string | null;
  categoria: string | null;
  cantidad: number | null;
  precio_unitario: number | null;
  subtotal: number | null;
}

const COLORES_PIE = ["#4f46e5", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#8b5cf6"];

function toInputDateValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parsearFechaSegura(valorFecha: string): Date {
  const limpio = valorFecha.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpio)) {
    const [y, m, d] = limpio.split("-").map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }
  const isoNormalizado =
    limpio.includes(" ") && !limpio.includes("T") ? limpio.replace(" ", "T") : limpio;
  return new Date(isoNormalizado);
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ nombre?: string; rol?: string; email?: string } | null>(null);
  const [cajaAbierta, setCajaAbierta] = useState(false);
  const [cajaActivaInfo, setCajaActivaInfo] = useState<{
    id: number;
    monto_apertura: number;
    fecha_apertura: string;
  } | null>(null);

  const hoy = useMemo(() => new Date(), []);
  const haceUnMes = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    d.setDate(1);
    return d;
  }, []);

  const [rango, setRango] = useState<RangoTiempo>("dia");
  const [fechaDesdeInput, setFechaDesdeInput] = useState<string>(() => toInputDateValue(haceUnMes));
  const [fechaHastaInput, setFechaHastaInput] = useState<string>(() => toInputDateValue(hoy));

  const [productos, setProductos] = useState<ProductoRow[]>([]);
  const [filasPeriodo, setFilasPeriodo] = useState<VentaPeriodoRpcRow[]>([]);
  const [creditosPendientes, setCreditosPendientes] = useState<{
    cantidad: number;
    saldoPendiente: number;
  }>({ cantidad: 0, saldoPendiente: 0 });

  const cargarVentasPeriodo = async (
    rangoActual: RangoTiempo,
    desdeStr: string,
    hastaStr: string
  ) => {
    const { data, error } = await supabase.rpc("obtener_ventas_por_periodo", {
      p_periodo: rangoActual,
      p_fecha_desde: rangoActual === "personalizado" ? desdeStr : null,
      p_fecha_hasta: rangoActual === "personalizado" ? hastaStr : null,
    });

    if (!error) {
      setFilasPeriodo((data as VentaPeriodoRpcRow[]) || []);
    } else {
      setFilasPeriodo([]);
    }
  };

  const cargarReportesYStock = async (
    rangoActual: RangoTiempo = rango,
    desdeStr: string = fechaDesdeInput,
    hastaStr: string = fechaHastaInput
  ) => {
    const [{ data: prodData }, { data: credData }] = await Promise.all([
      supabase
        .from("productos")
        .select(
          "id, nombre, categoria, stock_actual, stock_minimo, precio_venta, precio_compra, proveedores(nombre, telefono)"
        )
        .order("stock_actual", { ascending: true })
        .range(0, 4999),
      supabase
        .from("creditos")
        .select("total_credito, monto_abonado, estado")
        .in("estado", ["pendiente", "abonado"]),
    ]);

    setProductos((prodData as unknown as ProductoRow[]) || []);

    const saldo = (credData || []).reduce(
      (acc: number, c: { total_credito?: number; monto_abonado?: number }) =>
        acc + Math.max(0, Number(c.total_credito || 0) - Number(c.monto_abonado || 0)),
      0
    );
    setCreditosPendientes({
      cantidad: credData?.length || 0,
      saldoPendiente: saldo,
    });

    await cargarVentasPeriodo(rangoActual, desdeStr, hastaStr);
  };

  useEffect(() => {
    async function loadData() {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      if (!authUser) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("usuarios")
        .select("nombre, rol")
        .eq("id", authUser.id)
        .single();

      setUser({ email: authUser.email, ...profile });

      const { data: caja } = await supabase
        .from("caja")
        .select("id, monto_apertura, fecha_apertura")
        .eq("responsable_id", authUser.id)
        .eq("estado", "abierta")
        .order("fecha_apertura", { ascending: false })
        .limit(1)
        .maybeSingle();

      setCajaAbierta(!!caja);
      setCajaActivaInfo(caja || null);

      await cargarReportesYStock("dia", fechaDesdeInput, fechaHastaInput);
      setLoading(false);
    }
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  useEffect(() => {
    if (!loading) {
      cargarVentasPeriodo(rango, fechaDesdeInput, fechaHastaInput);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rango, fechaDesdeInput, fechaHastaInput]);

  const ventasUnicas = useMemo(() => {
    const mapa = new Map<number, VentaPeriodoRpcRow>();
    for (const fila of filasPeriodo) {
      if (!mapa.has(Number(fila.venta_id))) {
        mapa.set(Number(fila.venta_id), fila);
      }
    }
    return Array.from(mapa.values()).sort(
      (a, b) => parsearFechaSegura(a.fecha).getTime() - parsearFechaSegura(b.fecha).getTime()
    );
  }, [filasPeriodo]);

  const resumenVentas = useMemo(() => {
    return ventasUnicas.reduce(
      (acc, v) => {
        acc.total += Number(v.total || 0);
        acc.efectivo += Number(v.monto_efectivo || 0);
        acc.qr += Number(v.monto_qr || 0);
        acc.operaciones += 1;
        return acc;
      },
      { total: 0, efectivo: 0, qr: 0, operaciones: 0 }
    );
  }, [ventasUnicas]);

  const topProductos = useMemo(() => {
    const mapa = new Map<
      number,
      { producto_id: number; nombre: string; categoria: string; unidades: number; ingresos: number }
    >();

    for (const fila of filasPeriodo) {
      if (!fila.producto_id || !fila.cantidad || Number(fila.cantidad) <= 0) continue;

      const prodId = Number(fila.producto_id);
      const unidades = Number(fila.cantidad || 0);
      const ingresos =
        fila.subtotal !== undefined && fila.subtotal !== null
          ? Number(fila.subtotal)
          : unidades * Number(fila.precio_unitario || 0);

      const actual = mapa.get(prodId) || {
        producto_id: prodId,
        nombre: fila.producto_nombre || `Producto #${prodId}`,
        categoria: fila.categoria || "General",
        unidades: 0,
        ingresos: 0,
      };

      actual.unidades += unidades;
      actual.ingresos += ingresos;
      mapa.set(prodId, actual);
    }

    return Array.from(mapa.values())
      .sort((a, b) => b.unidades - a.unidades)
      .slice(0, 8);
  }, [filasPeriodo]);

  const alertasStock = useMemo(() => {
    return productos.filter(
      (p) => Number(p.stock_actual ?? 0) <= Number(p.stock_minimo ?? 5)
    );
  }, [productos]);

  const agotadosCount = useMemo(
    () => productos.filter((p) => Number(p.stock_actual ?? 0) <= 0).length,
    [productos]
  );

  const stockPorCategoria = useMemo(() => {
    const mapa = new Map<string, { categoria: string; unidades: number; items: number }>();
    for (const p of productos) {
      const cat = (p.categoria || "Sin categoría").trim();
      const actual = mapa.get(cat) || { categoria: cat, unidades: 0, items: 0 };
      actual.unidades += Math.max(0, Number(p.stock_actual || 0));
      actual.items += 1;
      mapa.set(cat, actual);
    }
    return Array.from(mapa.values()).sort((a, b) => b.unidades - a.unidades);
  }, [productos]);

  const serieVentas = useMemo(() => {
    const mapa = new Map<string, { etiqueta: string; efectivo: number; qr: number; total: number }>();

    for (const v of ventasUnicas) {
      const fechaObj = parsearFechaSegura(v.fecha);
      const etiqueta =
        rango === "dia"
          ? `${String(fechaObj.getHours()).padStart(2, "0")}:00`
          : rango === "anio"
          ? fechaObj.toLocaleDateString("es-BO", { month: "short" })
          : fechaObj.toLocaleDateString("es-BO", { day: "2-digit", month: "short" });

      const actual = mapa.get(etiqueta) || { etiqueta, efectivo: 0, qr: 0, total: 0 };
      const ef = Number(v.monto_efectivo || 0);
      const qr = Number(v.monto_qr || 0);
      actual.efectivo += ef;
      actual.qr += qr;
      actual.total += Number(v.total || ef + qr);
      mapa.set(etiqueta, actual);
    }

    return Array.from(mapa.values());
  }, [ventasUnicas, rango]);

  const etiquetaRango =
    rango === "dia"
      ? "Hoy"
      : rango === "semana"
      ? "Semana"
      : rango === "mes"
      ? "Mes"
      : rango === "anio"
      ? "Año"
      : `${fechaDesdeInput} a ${fechaHastaInput}`;

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center font-bold text-indigo-600">
        Cargando...
      </div>
    );
  }

  return (
    <main className="max-w-7xl mx-auto space-y-6 text-gray-800">
      <header className="bg-white rounded-3xl p-6 border border-white shadow-sm flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900">
              ¡Hola, {user?.nombre}! 👋
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Control de inventario, productos por reponer y ventas por período.
            </p>
            {!cajaAbierta && (
              <p className="mt-3 text-xs bg-amber-100 text-amber-900 px-3 py-1.5 rounded-xl inline-block font-bold">
                ⚠️ No tienes una caja abierta. Ve a &ldquo;Control de Caja&rdquo; para iniciar.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-gray-100 p-1 rounded-2xl flex flex-wrap">
              {(["dia", "semana", "mes", "anio", "personalizado"] as RangoTiempo[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRango(item)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase transition ${
                    rango === item
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {item === "dia"
                    ? "Hoy"
                    : item === "semana"
                    ? "Semana"
                    : item === "mes"
                    ? "Mes"
                    : item === "anio"
                    ? "Año"
                    : "Rango"}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => cargarReportesYStock(rango, fechaDesdeInput, fechaHastaInput)}
              className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-2xl text-xs font-black inline-flex items-center gap-1.5 transition"
            >
              <RefreshCw size={14} /> Actualizar
            </button>
          </div>
        </div>

        {rango === "personalizado" && (
          <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-indigo-700">
              <Calendar size={14} /> Rango de fechas:
            </span>
            <label className="text-xs font-bold text-gray-600 flex items-center gap-1.5">
              Desde
              <input
                type="date"
                value={fechaDesdeInput}
                onChange={(e) => setFechaDesdeInput(e.target.value)}
                className="bg-gray-100 border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-800 outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </label>
            <label className="text-xs font-bold text-gray-600 flex items-center gap-1.5">
              Hasta
              <input
                type="date"
                value={fechaHastaInput}
                onChange={(e) => setFechaHastaInput(e.target.value)}
                className="bg-gray-100 border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-800 outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </label>
          </div>
        )}
      </header>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-3xl border border-white shadow-lg shadow-indigo-100/60">
          <p className="text-xs font-black uppercase text-emerald-600">
            Ventas ({etiquetaRango})
          </p>
          <p className="text-2xl md:text-3xl font-black text-gray-900 mt-1">
            Bs {resumenVentas.total.toFixed(2)}
          </p>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            Ef: Bs {resumenVentas.efectivo.toFixed(2)} · QR: Bs {resumenVentas.qr.toFixed(2)}
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-white shadow-lg shadow-indigo-100/60">
          <p className="text-xs font-black uppercase text-rose-600">
            Faltantes / Stock Mínimo
          </p>
          <p className="text-2xl md:text-3xl font-black text-gray-900 mt-1">
            {alertasStock.length}
          </p>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            {agotadosCount} agotados de {productos.length} productos
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-white shadow-lg shadow-indigo-100/60">
          <p className="text-xs font-black uppercase text-indigo-600">
            Estado de Caja
          </p>
          <p className="text-xl md:text-2xl font-black text-gray-900 mt-1">
            {cajaAbierta ? `Abierta (#${cajaActivaInfo?.id})` : "Sin caja abierta"}
          </p>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            {cajaAbierta
              ? `Apertura: Bs ${Number(cajaActivaInfo?.monto_apertura || 0).toFixed(2)}`
              : "Abre turno en Control de Caja"}
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-white shadow-lg shadow-indigo-100/60">
          <p className="text-xs font-black uppercase text-amber-600">
            Créditos Pendientes
          </p>
          <p className="text-2xl md:text-3xl font-black text-gray-900 mt-1">
            Bs {creditosPendientes.saldoPendiente.toFixed(2)}
          </p>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            {creditosPendientes.cantidad} cuentas por cobrar
          </p>
        </div>
      </section>

      {/* GRÁFICOS */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-white shadow-lg shadow-indigo-100/60">
          <h3 className="text-sm font-black uppercase text-gray-800 mb-4">
            Ventas por Período (Efectivo vs QR)
          </h3>
          {serieVentas.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-gray-400 font-bold">
              No hay ventas registradas en este rango.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serieVentas}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="etiqueta" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="efectivo" name="Efectivo (Bs)" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="qr" name="QR (Bs)" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-3xl border border-white shadow-lg shadow-indigo-100/60">
          <h3 className="text-sm font-black uppercase text-gray-800 mb-4">
            Unidades en Stock por Categoría
          </h3>
          {stockPorCategoria.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-gray-400 font-bold">
              Sin productos registrados.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockPorCategoria}
                    dataKey="unidades"
                    nameKey="categoria"
                    cx="50%"
                    cy="50%"
                    outerRadius={75}
                    label
                  >
                    {stockPorCategoria.map((_, i) => (
                      <Cell key={`c-${i}`} fill={COLORES_PIE[i % COLORES_PIE.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* MÁS VENDIDOS Y REPOSICIÓN */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-white shadow-lg shadow-indigo-100/60 overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-sm font-black uppercase text-gray-800">
              Productos Más Vendidos ({etiquetaRango})
            </h3>
          </div>
          {topProductos.length === 0 ? (
            <div className="p-10 text-center text-sm text-gray-400 font-bold">
              No hay ventas de productos en este período.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {topProductos.map((item, idx) => (
                <div
                  key={item.producto_id}
                  className="px-6 py-4 flex items-center justify-between text-sm"
                >
                  <div>
                    <span className="font-black text-indigo-600 mr-2">#{idx + 1}</span>
                    <span className="font-bold text-gray-800">{item.nombre}</span>
                    <span className="ml-2 text-xs text-gray-400">{item.categoria}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-black text-gray-900">{item.unidades} und.</span>
                    <p className="text-xs font-bold text-emerald-600">
                      Bs {item.ingresos.toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-white shadow-lg shadow-indigo-100/60 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-sm font-black uppercase text-gray-800 flex items-center gap-2">
              <AlertTriangle size={16} className="text-rose-600" />
              Productos Faltantes / Stock Mínimo
            </h3>
            <span className="text-xs font-black px-3 py-1 rounded-full bg-rose-50 text-rose-700">
              {alertasStock.length} items
            </span>
          </div>

          {alertasStock.length === 0 ? (
            <div className="p-10 text-center text-sm text-emerald-600 font-bold">
              Todo el inventario está por encima de su stock mínimo.
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto divide-y divide-gray-100">
              {alertasStock.map((p) => {
                const sugerido = Math.max(
                  1,
                  Number(p.stock_minimo || 5) * 2 - Number(p.stock_actual || 0)
                );
                const provNombre = p.proveedores?.nombre || "Sin proveedor";
                const provTel = p.proveedores?.telefono;

                return (
                  <div
                    key={p.id}
                    className="px-6 py-4 flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-black text-gray-800">{p.nombre}</p>
                      <p className="text-xs text-gray-500">
                        Proveedor: <strong className="text-gray-700">{provNombre}</strong>
                        {provTel ? ` · Tel: ${provTel}` : ""}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-black ${
                          Number(p.stock_actual) <= 0
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        Stock: {p.stock_actual} / Mín: {p.stock_minimo}
                      </span>
                      <p className="text-[11px] font-bold text-indigo-700 mt-1">
                        Pedir ~{sugerido} und.
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}