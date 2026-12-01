"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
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
import {
  AlertTriangle,
  Package,
  TrendingUp,
  Wallet,
  CreditCard,
  RefreshCw,
} from "lucide-react";

type RangoTiempo = "dia" | "semana" | "mes";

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

interface VentaRow {
  id: number;
  total: number;
  monto_efectivo: number;
  monto_qr: number;
  fecha: string;
}

interface DetalleVentaRow {
  id: number;
  venta_id: number;
  producto_id: number;
  cantidad: number;
  precio_unitario: number;
  ventas?: {
    fecha: string;
  } | null;
  productos?: {
    nombre: string;
    categoria: string | null;
  } | null;
}

const COLORES_PIE = ["#4f46e5", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#8b5cf6"];

function getFechaInicioRango(rango: RangoTiempo): Date {
  const ahora = new Date();
  const inicio = new Date(ahora);

  if (rango === "dia") {
    inicio.setHours(0, 0, 0, 0);
  } else if (rango === "semana") {
    const diaSemana = inicio.getDay(); // 0 = domingo
    const diff = diaSemana === 0 ? 6 : diaSemana - 1; // lunes como inicio de semana
    inicio.setDate(inicio.getDate() - diff);
    inicio.setHours(0, 0, 0, 0);
  } else {
    inicio.setDate(1);
    inicio.setHours(0, 0, 0, 0);
  }

  return inicio;
}

export default function InicioDashboardPage() {
  const [rango, setRango] = useState<RangoTiempo>("dia");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [productos, setProductos] = useState<ProductoRow[]>([]);
  const [ventas, setVentas] = useState<VentaRow[]>([]);
  const [detallesVentas, setDetallesVentas] = useState<DetalleVentaRow[]>([]);
  const [cajaAbierta, setCajaAbierta] = useState<any | null>(null);
  const [creditosPendientes, setCreditosPendientes] = useState<{
    cantidad: number;
    saldoPendiente: number;
  }>({ cantidad: 0, saldoPendiente: 0 });

  const cargarDatos = async () => {
    setLoading(true);
    setErrorMsg(null);

    const [
      { data: prodData, error: prodErr },
      { data: ventasData, error: ventasErr },
      { data: detData, error: detErr },
      { data: cajaData, error: cajaErr },
      { data: credData, error: credErr },
    ] = await Promise.all([
      supabase
        .from("productos")
        .select("id, nombre, categoria, stock_actual, stock_minimo, precio_venta, precio_compra, proveedores(nombre, telefono)")
        .order("stock_actual", { ascending: true }),
      supabase
        .from("ventas")
        .select("id, total, monto_efectivo, monto_qr, fecha")
        .order("fecha", { ascending: true }),
      supabase
        .from("detalle_ventas")
        .select("id, venta_id, producto_id, cantidad, precio_unitario, ventas(fecha), productos(nombre, categoria)"),
      supabase
        .from("caja")
        .select("id, estado, monto_apertura, fecha_apertura")
        .eq("estado", "abierta")
        .order("id", { ascending: false })
        .limit(1),
      supabase
        .from("creditos")
        .select("total_credito, monto_abonado, estado")
        .in("estado", ["pendiente", "abonado"]),
    ]);

    if (prodErr || ventasErr || detErr || cajaErr || credErr) {
      const msg =
        prodErr?.message ||
        ventasErr?.message ||
        detErr?.message ||
        cajaErr?.message ||
        credErr?.message ||
        "Error al cargar datos";
      setErrorMsg(msg);
      setLoading(false);
      return;
    }

    setProductos((prodData as any) || []);
    setVentas((ventasData as any) || []);
    setDetallesVentas((detData as any) || []);
    setCajaAbierta(cajaData && cajaData.length > 0 ? cajaData[0] : null);

    const saldo = (credData || []).reduce(
      (acc: number, c: any) =>
        acc + Math.max(0, Number(c.total_credito || 0) - Number(c.monto_abonado || 0)),
      0
    );
    setCreditosPendientes({
      cantidad: credData?.length || 0,
      saldoPendiente: saldo,
    });

    setLoading(false);
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const fechaDesde = useMemo(() => getFechaInicioRango(rango), [rango]);

  // Ventas filtradas según Día / Semana / Mes
  const ventasFiltradas = useMemo(() => {
    return ventas.filter((v) => v.fecha && new Date(v.fecha) >= fechaDesde);
  }, [ventas, fechaDesde]);

  const resumenVentas = useMemo(() => {
    return ventasFiltradas.reduce(
      (acc, v) => {
        acc.total += Number(v.total || 0);
        acc.efectivo += Number(v.monto_efectivo || 0);
        acc.qr += Number(v.monto_qr || 0);
        acc.operaciones += 1;
        return acc;
      },
      { total: 0, efectivo: 0, qr: 0, operaciones: 0 }
    );
  }, [ventasFiltradas]);

  // Productos más vendidos según Día / Semana / Mes
  const topProductos = useMemo(() => {
    const mapa = new Map<
      number,
      { producto_id: number; nombre: string; categoria: string; unidades: number; ingresos: number }
    >();

    for (const d of detallesVentas) {
      const fechaVenta = (d.ventas as any)?.fecha;
      if (!fechaVenta || new Date(fechaVenta) < fechaDesde) continue;

      const prodInfo = d.productos as any;
      const nombre = prodInfo?.nombre || `Producto #${d.producto_id}`;
      const categoria = prodInfo?.categoria || "General";
      const unidades = Number(d.cantidad || 0);
      const ingresos = unidades * Number(d.precio_unitario || 0);

      const actual = mapa.get(d.producto_id) || {
        producto_id: d.producto_id,
        nombre,
        categoria,
        unidades: 0,
        ingresos: 0,
      };

      actual.unidades += unidades;
      actual.ingresos += ingresos;
      mapa.set(d.producto_id, actual);
    }

    return Array.from(mapa.values())
      .sort((a, b) => b.unidades - a.unidades)
      .slice(0, 8);
  }, [detallesVentas, fechaDesde]);

  // Productos con stock bajo o agotado
  const alertasStock = useMemo(() => {
    return productos.filter(
      (p) => Number(p.stock_actual ?? 0) <= Number(p.stock_minimo ?? 5)
    );
  }, [productos]);

  const agotadosCount = useMemo(
    () => productos.filter((p) => Number(p.stock_actual ?? 0) <= 0).length,
    [productos]
  );

  // Stock por categoría para gráfico circular / barras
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

  // Serie de ventas agrupada para gráfico de barras
  const serieVentas = useMemo(() => {
    const mapa = new Map<string, { etiqueta: string; efectivo: number; qr: number; total: number }>();

    for (const v of ventasFiltradas) {
      const fechaObj = new Date(v.fecha);
      let etiqueta = "";
      if (rango === "dia") {
        etiqueta = `${String(fechaObj.getHours()).padStart(2, "0")}:00`;
      } else {
        etiqueta = fechaObj.toLocaleDateString("es-BO", { day: "2-digit", month: "short" });
      }

      const actual = mapa.get(etiqueta) || { etiqueta, efectivo: 0, qr: 0, total: 0 };
      const ef = Number(v.monto_efectivo || 0);
      const qr = Number(v.monto_qr || 0);
      actual.efectivo += ef;
      actual.qr += qr;
      actual.total += Number(v.total || ef + qr);
      mapa.set(etiqueta, actual);
    }

    return Array.from(mapa.values());
  }, [ventasFiltradas, rango]);

  if (loading) {
    return (
      <div className="p-10 max-w-7xl mx-auto text-center text-gray-500 font-bold">
        Cargando panel de inicio, inventario y ventas...
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">
      {/* ENCABEZADO Y FILTRO DE TIEMPO */}
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">Inicio y Control de Tienda</h1>
          <p className="text-sm text-gray-500 font-medium mt-1">
            Inventario actual, productos por reponer y rendimiento de ventas por período.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-white p-1 rounded-2xl border border-gray-200 shadow-sm flex">
            {(["dia", "semana", "mes"] as RangoTiempo[]).map((item) => (
              <button
                key={item}
                onClick={() => setRango(item)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition ${
                  rango === item
                    ? "bg-indigo-600 text-white shadow"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {item === "dia" ? "Hoy" : item === "semana" ? "Semana" : "Mes"}
              </button>
            ))}
          </div>

          <button
            onClick={cargarDatos}
            className="bg-white px-4 py-2.5 rounded-2xl border border-gray-200 text-xs font-black text-gray-700 hover:bg-gray-50 flex items-center gap-2 shadow-sm"
          >
            <RefreshCw size={14} /> Actualizar
          </button>

          <a
            href="/caja"
            className="bg-indigo-600 text-white px-5 py-2.5 rounded-2xl text-xs font-black hover:bg-indigo-700 shadow"
          >
            Ir a Caja →
          </a>
        </div>
      </header>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-2xl text-sm font-bold">
          Error al cargar información: {errorMsg}
        </div>
      )}

      {/* KPIs PRINCIPALES */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-xs font-black uppercase">Ventas ({rango})</span>
            <TrendingUp size={18} />
          </div>
          <p className="text-3xl font-black text-gray-900 mt-2">
            Bs {resumenVentas.total.toFixed(2)}
          </p>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            Ef: Bs {resumenVentas.efectivo.toFixed(2)} · QR: Bs {resumenVentas.qr.toFixed(2)} ({resumenVentas.operaciones} ventas)
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-xs font-black uppercase">Por Reponer</span>
            <AlertTriangle size={18} />
          </div>
          <p className="text-3xl font-black text-gray-900 mt-2">{alertasStock.length}</p>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            {agotadosCount} agotados · {productos.length} productos totales
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between text-indigo-600">
            <span className="text-xs font-black uppercase">Estado de Caja</span>
            <Wallet size={18} />
          </div>
          <p className="text-2xl font-black text-gray-900 mt-2">
            {cajaAbierta ? `Abierta (#${cajaAbierta.id})` : "Sin caja abierta"}
          </p>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            {cajaAbierta
              ? `Apertura: Bs ${Number(cajaAbierta.monto_apertura || 0).toFixed(2)}`
              : "Abre turno antes de registrar ventas"}
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-xs font-black uppercase">Créditos Pendientes</span>
            <CreditCard size={18} />
          </div>
          <p className="text-3xl font-black text-gray-900 mt-2">
            Bs {creditosPendientes.saldoPendiente.toFixed(2)}
          </p>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            {creditosPendientes.cantidad} cuentas por cobrar
          </p>
        </div>
      </section>

      {/* GRÁFICOS: VENTAS POR PERÍODO Y STOCK POR CATEGORÍA */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <h2 className="text-sm font-black uppercase text-gray-800 mb-4">
            Ventas en el Período (Efectivo vs QR)
          </h2>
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

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <h2 className="text-sm font-black uppercase text-gray-800 mb-4">
            Unidades en Stock por Categoría
          </h2>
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
                    {stockPorCategoria.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORES_PIE[index % COLORES_PIE.length]}
                      />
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

      {/* PRODUCTOS MÁS VENDIDOS Y ALERTAS DE REPOSICIÓN */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* MÁS VENDIDOS */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-sm font-black uppercase text-gray-800">
              Productos Más Vendidos ({rango})
            </h2>
          </div>

          {topProductos.length === 0 ? (
            <div className="p-10 text-center text-sm text-gray-400 font-bold">
              Sin ventas de productos en este período.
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

        {/* ALERTA DE STOCK BAJO / REPOSICIÓN PARA EMPLEADOS */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-black uppercase text-gray-800 flex items-center gap-2">
              <Package size={16} className="text-rose-600" />
              Productos Faltantes / Stock Mínimo
            </h2>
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
                const proveedorNombre = (p.proveedores as any)?.nombre || "Sin proveedor";
                const proveedorTel = (p.proveedores as any)?.telefono;

                return (
                  <div
                    key={p.id}
                    className="px-6 py-4 flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-black text-gray-800">{p.nombre}</p>
                      <p className="text-xs text-gray-500">
                        Proveedor: <strong className="text-gray-700">{proveedorNombre}</strong>
                        {proveedorTel ? ` · Tel: ${proveedorTel}` : ""}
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
    </div>
  );
}