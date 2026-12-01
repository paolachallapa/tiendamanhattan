"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "../../lib/supabase";
import {
  Trash2,
  ShoppingCart,
  Search,
  Plus,
  Minus,
  History,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Banknote,
  QrCode,
} from "lucide-react";

export default function VentasPage() {
  const [productos, setProductos] = useState<any[]>([]);
  const [carrito, setCarrito] = useState<any[]>([]);
  const [procesando, setProcesando] = useState(false);
  const [caja, setCaja] = useState<any>(null);
  const [busqueda, setBusqueda] = useState<string>("");
  const [mensaje, setMensaje] = useState<string>("");

  const [montoEfectivo, setMontoEfectivo] = useState<number>(0);
  const [montoQR, setMontoQR] = useState<number>(0);

  const cargarProductosConStock = async () => {
    const { data: prods } = await supabase
      .from("productos")
      .select("*")
      .gt("stock_actual", 0)
      .order("nombre", { ascending: true });
    if (prods) setProductos(prods);
  };

  useEffect(() => {
    const fetchData = async () => {
      await cargarProductosConStock();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user?.id) {
        const { data: cajaAbierta } = await supabase
          .from("caja")
          .select("*")
          .eq("responsable_id", user.id)
          .eq("estado", "abierta")
          .order("fecha_apertura", { ascending: false })
          .limit(1)
          .maybeSingle();

        setCaja(cajaAbierta);
      }
    };
    fetchData();
  }, []);

  const agregarAlCarrito = (producto: any) => {
    const itemEnCarrito = carrito.find((item) => item.id === producto.id);
    const cantidadActualEnCarrito = itemEnCarrito ? itemEnCarrito.cantidad : 0;

    if (cantidadActualEnCarrito + 1 > Number(producto.stock_actual)) {
      alert(
        `No hay más stock disponible para ${producto.nombre}. Stock actual: ${producto.stock_actual}`
      );
      return;
    }

    if (itemEnCarrito) {
      setCarrito(
        carrito.map((item) =>
          item.id === producto.id ? { ...item, cantidad: item.cantidad + 1 } : item
        )
      );
    } else {
      setCarrito([...carrito, { ...producto, cantidad: 1 }]);
    }
  };

  const cambiarCantidadCarrito = (productoId: number, delta: number) => {
    setCarrito((prev) =>
      prev
        .map((item) => {
          if (item.id !== productoId) return item;
          const nuevaCant = item.cantidad + delta;
          if (nuevaCant <= 0) return null;
          if (nuevaCant > Number(item.stock_actual)) {
            alert(
              `Stock máximo disponible para ${item.nombre}: ${item.stock_actual}`
            );
            return item;
          }
          return { ...item, cantidad: nuevaCant };
        })
        .filter(Boolean) as any[]
    );
  };

  const eliminarDelCarrito = (productoId: number) => {
    setCarrito((prev) => prev.filter((item) => item.id !== productoId));
  };

  const totalVenta = useMemo(() => {
    return carrito.reduce(
      (sum, item) => sum + parseFloat(item.precio_venta) * item.cantidad,
      0
    );
  }, [carrito]);

  const sumaPagos = Number(montoEfectivo || 0) + Number(montoQR || 0);
  const diferenciaPago = Number((sumaPagos - totalVenta).toFixed(2));
  const pagoCuadrado = carrito.length > 0 && Math.abs(diferenciaPago) <= 0.01;

  const registrarMovimientos = async (items: any[], userId: string) => {
    const resumen = items.reduce((acc: Record<string, number>, item) => {
      const cat = item.categoria || "otros";
      acc[cat] = (acc[cat] || 0) + parseFloat(item.precio_venta) * item.cantidad;
      return acc;
    }, {});

    const movimientos = Object.entries(resumen).map(([categoria, monto]) => ({
      tipo: "VENTA",
      categoria,
      monto,
      usuario_id: userId,
      monto_efectivo: montoEfectivo,
      monto_qr: montoQR,
      caja_id: caja.id,
    }));

    await supabase.from("movimientos_caja").insert(movimientos);
  };

  const finalizarVenta = async () => {
    if (carrito.length === 0 || !caja) return;
    if (!pagoCuadrado) {
      alert(
        `El total pagado (Bs ${sumaPagos.toFixed(
          2
        )}) no coincide con el total de la venta (Bs ${totalVenta.toFixed(2)})`
      );
      return;
    }

    setProcesando(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: venta, error: ventaError } = await supabase
      .from("ventas")
      .insert([
        {
          total: totalVenta,
          monto_efectivo: montoEfectivo,
          monto_qr: montoQR,
          usuario_id: user?.id,
          caja_id: caja.id,
        },
      ])
      .select()
      .single();

    if (ventaError) {
      setProcesando(false);
      alert("Error al registrar venta");
      return;
    }

    await registrarMovimientos(carrito, user?.id || "");

    for (const item of carrito) {
      const nuevoStock = Number(item.stock_actual) - Number(item.cantidad);
      await supabase
        .from("productos")
        .update({ stock_actual: nuevoStock })
        .eq("id", item.id);

      await supabase.from("detalle_ventas").insert([
        {
          venta_id: venta.id,
          producto_id: item.id,
          cantidad: item.cantidad,
          precio_unitario: item.precio_venta,
        },
      ]);
    }

    setCarrito([]);
    setMontoEfectivo(0);
    setMontoQR(0);
    setProcesando(false);
    setMensaje("Venta registrada exitosamente");
    setTimeout(() => setMensaje(""), 3500);

    await cargarProductosConStock();
  };

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return productos;
    return productos.filter(
      (p) =>
        p.nombre?.toLowerCase().includes(q) ||
        p.categoria?.toLowerCase().includes(q)
    );
  }, [productos, busqueda]);

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ENCABEZADO */}
        <header className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
           
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900">
                Punto de Venta
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Selecciona productos, arma el pedido y registra el cobro.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {caja ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                <CheckCircle2 size={15} />
                Caja #{caja.id} abierta
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-black bg-rose-50 text-rose-700 border border-rose-200/80">
                <AlertTriangle size={15} />
                Sin caja abierta
              </span>
            )}

            <a
              href="/ventas/historial"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-2xl text-xs font-black inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <History size={15} />
              Historial
            </a>
          </div>
        </header>

        {mensaje && (
          <div className="bg-emerald-600 text-white px-5 py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm">
            <CheckCircle2 size={18} />
            <span>{mensaje}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA DE PRODUCTOS */}
          <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col h-[640px]">
            <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100">
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <ShoppingCart size={18} className="text-indigo-600" />
                Catálogo Disponible
              </h2>
              <span className="text-xs font-bold text-slate-400">
                {productosFiltrados.length} productos
              </span>
            </div>

            <div className="relative mb-4">
              <Search
                size={18}
                className="text-slate-400 absolute left-4 top-1/2 -translate-y-1/2"
              />
              <input
                type="text"
                placeholder="Buscar producto o categoría..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition"
              />
            </div>

            <div className="overflow-y-auto flex-1 pr-1 space-y-2.5">
              {productosFiltrados.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center text-slate-400 text-sm font-bold py-10">
                  No se encontraron productos con stock
                </div>
              ) : (
                productosFiltrados.map((p) => {
                  const enCarrito =
                    carrito.find((item) => item.id === p.id)?.cantidad || 0;
                  const stockDisponible = Number(p.stock_actual) - enCarrito;
                  const sinStock = stockDisponible <= 0;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => !sinStock && agregarAlCarrito(p)}
                      disabled={sinStock}
                      className={`flex justify-between items-center w-full p-4 rounded-2xl border text-left transition cursor-pointer ${
                        sinStock
                          ? "bg-slate-50 border-slate-100 opacity-50 cursor-not-allowed"
                          : "bg-slate-50/70 hover:bg-indigo-50/70 border-slate-200/70 hover:border-indigo-200"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {p.nombre}
                          </span>
                          {enCarrito > 0 && (
                            <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                              {enCarrito} en carrito
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-xs font-semibold mt-0.5 block ${
                            sinStock ? "text-rose-600" : "text-slate-500"
                          }`}
                        >
                          Stock disponible: {stockDisponible}
                        </span>
                      </div>

                      <span className="text-indigo-700 font-black text-base bg-white px-3.5 py-1.5 rounded-xl border border-slate-200/70 shrink-0">
                        Bs {Number(p.precio_venta).toFixed(2)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* COLUMNA DEL CARRITO Y COBRO */}
          <section className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between h-[640px]">
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
                <h2 className="text-base font-black text-slate-900">
                  Detalle de Venta
                </h2>
                <span className="text-xs font-black px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                  {carrito.reduce((acc, i) => acc + i.cantidad, 0)} und.
                </span>
              </div>

              <div className="overflow-y-auto flex-1 space-y-2.5 pr-1">
                {carrito.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-slate-400 text-sm font-bold py-10">
                    El carrito está vacío
                  </div>
                ) : (
                  carrito.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between items-center gap-3 p-3.5 bg-slate-50 border border-slate-200/70 rounded-2xl"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-slate-900 truncate">
                          {item.nombre}
                        </p>
                        <p className="text-xs text-slate-500 font-semibold mt-0.5">
                          Bs {Number(item.precio_venta).toFixed(2)} c/u
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="inline-flex items-center gap-1 bg-white border border-slate-200/80 rounded-xl p-0.5">
                          <button
                            type="button"
                            onClick={() => cambiarCantidadCarrito(item.id, -1)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                            title="Restar unidad"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="px-2 text-xs font-black text-slate-900">
                            {item.cantidad}
                          </span>
                          <button
                            type="button"
                            onClick={() => cambiarCantidadCarrito(item.id, 1)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                            title="Sumar unidad"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <span className="font-black text-sm text-slate-900 w-20 text-right">
                          Bs {(item.cantidad * item.precio_venta).toFixed(2)}
                        </span>

                        <button
                          type="button"
                          onClick={() => eliminarDelCarrito(item.id)}
                          className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                          title="Quitar del carrito"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Total a Cobrar
                </span>
                <span className="text-3xl font-black text-slate-900">
                  Bs {totalVenta.toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-black uppercase text-slate-500 inline-flex items-center gap-1">
                      <Banknote size={13} className="text-emerald-600" />
                      Efectivo
                    </label>
                    {totalVenta > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setMontoEfectivo(Number(totalVenta.toFixed(2)));
                          setMontoQR(0);
                        }}
                        className="text-[10px] font-black text-emerald-700 hover:underline cursor-pointer"
                      >
                        Todo
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                    value={montoEfectivo || ""}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onChange={(e) => setMontoEfectivo(Number(e.target.value))}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-black uppercase text-slate-500 inline-flex items-center gap-1">
                      <QrCode size={13} className="text-indigo-600" />
                      QR
                    </label>
                    {totalVenta > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setMontoQR(Number(totalVenta.toFixed(2)));
                          setMontoEfectivo(0);
                        }}
                        className="text-[10px] font-black text-indigo-700 hover:underline cursor-pointer"
                      >
                        Todo
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition"
                    value={montoQR || ""}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onChange={(e) => setMontoQR(Number(e.target.value))}
                  />
                </div>
              </div>

              {carrito.length > 0 && (
                <div className="flex items-center justify-between text-xs font-bold px-1">
                  <span className="text-slate-500">
                    Pagado: Bs {sumaPagos.toFixed(2)}
                  </span>
                  {pagoCuadrado ? (
                    <span className="text-emerald-700 font-black">
                      ✓ Monto exacto
                    </span>
                  ) : diferenciaPago < 0 ? (
                    <span className="text-rose-600 font-black">
                      Falta: Bs {Math.abs(diferenciaPago).toFixed(2)}
                    </span>
                  ) : (
                    <span className="text-amber-700 font-black">
                      Excede por: Bs {diferenciaPago.toFixed(2)}
                    </span>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={procesando || carrito.length === 0 || !caja || !pagoCuadrado}
                onClick={finalizarVenta}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white py-3.5 rounded-2xl text-sm font-black shadow-sm transition cursor-pointer"
              >
                {!caja
                  ? "Abre una caja para vender"
                  : procesando
                  ? "Procesando..."
                  : "Confirmar Venta"}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}