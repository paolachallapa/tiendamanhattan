"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "../../lib/supabase";
import {
  ShoppingBag,
  Trash2,
  PlusCircle,
  Check,
  Search,
  ArrowLeft,
  History,
  CheckCircle2,
  AlertTriangle,
  Banknote,
  QrCode,
  Truck,
} from "lucide-react";

export default function ComprasPage() {
  const [productos, setProductos] = useState<any[]>([]);
  const [proveedores, setProveedores] = useState<any[]>([]);
  const [carrito, setCarrito] = useState<any[]>([]);
  const [procesando, setProcesando] = useState(false);
  const [proveedorSeleccionado, setProveedorSeleccionado] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [caja, setCaja] = useState<any>(null);
  const [mensaje, setMensaje] = useState("");

  const [montoEfectivo, setMontoEfectivo] = useState<number>(0);
  const [montoQr, setMontoQr] = useState<number>(0);

  useEffect(() => {
    const fetchData = async () => {
      const [prodRes, provRes, authRes] = await Promise.all([
        supabase.from("productos").select("*").order("nombre", { ascending: true }),
        supabase.from("proveedores").select("*").order("nombre", { ascending: true }),
        supabase.auth.getUser(),
      ]);

      if (prodRes.data) setProductos(prodRes.data);
      if (provRes.data) setProveedores(provRes.data);

      const userId = authRes.data.user?.id;
      if (userId) {
        const { data: cajaAbierta } = await supabase
          .from("caja")
          .select("*")
          .eq("estado", "abierta")
          .eq("responsable_id", userId)
          .order("fecha_apertura", { ascending: false })
          .limit(1)
          .maybeSingle();

        setCaja(cajaAbierta);
      }
    };
    fetchData();
  }, []);

  const agregarAlCarrito = (producto: any) => {
    setCarrito((prev) => {
      const existente = prev.find((item) => item.id === producto.id);
      if (existente) {
        return prev.map((item) =>
          item.id === producto.id
            ? { ...item, cantidad: Number(item.cantidad || 0) + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          ...producto,
          cantidad: 1,
          costo_unitario: Number(producto.precio_compra ?? 0),
        },
      ];
    });
  };

  const eliminarDelCarrito = (productoId: number) => {
    setCarrito((prev) => prev.filter((item) => item.id !== productoId));
  };

  const actualizarItem = (
    productoId: number,
    campo: "cantidad" | "costo_unitario",
    valor: number
  ) => {
    setCarrito((prev) =>
      prev.map((item) =>
        item.id === productoId ? { ...item, [campo]: valor } : item
      )
    );
  };

  const totalCompra = useMemo(() => {
    return carrito.reduce(
      (sum, item) =>
        sum + Number(item.cantidad || 0) * Number(item.costo_unitario || 0),
      0
    );
  }, [carrito]);

  const sumaPagos = Number(montoEfectivo || 0) + Number(montoQr || 0);
  const diferenciaPago = Number((sumaPagos - totalCompra).toFixed(2));
  const pagoCuadrado =
    carrito.length > 0 &&
    Boolean(proveedorSeleccionado) &&
    Math.abs(diferenciaPago) <= 0.01;

  const registrarMovimientos = async (
    items: any[],
    userId: string,
    cajaId: number
  ) => {
    const resumen = items.reduce((acc: Record<string, number>, item) => {
      const cat = item.categoria || "otros";
      acc[cat] =
        (acc[cat] || 0) +
        Number(item.cantidad || 0) * Number(item.costo_unitario || 0);
      return acc;
    }, {});

    const movimientos = Object.entries(resumen).map(([categoria, monto]) => ({
      tipo: "COMPRA",
      categoria,
      monto,
      monto_efectivo: montoEfectivo,
      monto_qr: montoQr,
      usuario_id: userId,
      caja_id: cajaId,
    }));

    await supabase.from("movimientos_caja").insert(movimientos);
  };

  const finalizarCompra = async () => {
    if (carrito.length === 0 || !proveedorSeleccionado) {
      alert("Selecciona un proveedor y agrega productos.");
      return;
    }

    if (Math.abs(diferenciaPago) > 0.01) {
      alert(
        `La suma de Efectivo y QR (Bs ${sumaPagos.toFixed(
          2
        )}) debe ser igual al total de la compra (Bs ${totalCompra.toFixed(2)}).`
      );
      return;
    }

    setProcesando(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user?.id) {
      setProcesando(false);
      alert("Sesión no válida. Vuelve a iniciar sesión.");
      return;
    }

    const { data: cajaAbierta, error: cajaError } = await supabase
      .from("caja")
      .select("id")
      .eq("estado", "abierta")
      .eq("responsable_id", user.id)
      .order("fecha_apertura", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (cajaError || !cajaAbierta) {
      setProcesando(false);
      alert(
        "No hay una caja abierta. Por favor, abre caja antes de realizar compras."
      );
      return;
    }

    const { data: compra, error: compraError } = await supabase
      .from("compras")
      .insert([
        {
          total: totalCompra,
          usuario_id: user.id,
          proveedor_id: proveedorSeleccionado,
          monto_efectivo: montoEfectivo,
          monto_qr: montoQr,
          caja_id: cajaAbierta.id,
        },
      ])
      .select()
      .single();

    if (compraError) {
      setProcesando(false);
      console.error(compraError);
      alert("Error al registrar la compra");
      return;
    }

    await registrarMovimientos(carrito, user.id, cajaAbierta.id);

    for (const item of carrito) {
      await supabase.from("detalle_compras").insert([
        {
          compra_id: compra.id,
          producto_id: item.id,
          cantidad: Number(item.cantidad || 0),
          costo_unitario: Number(item.costo_unitario || 0),
        },
      ]);
    }

    setCarrito([]);
    setProveedorSeleccionado("");
    setMontoEfectivo(0);
    setMontoQr(0);
    setProcesando(false);
    setMensaje("Compra registrada y movimientos guardados correctamente");
    setTimeout(() => setMensaje(""), 3500);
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

  const inputClass =
    "w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition";

  const labelClass =
    "block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5";

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ENCABEZADO */}
        <header className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
           
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900">
                Registrar Compra
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Asigna un proveedor, define costos y registra el egreso en caja.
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
              href="/compras/historial"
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
          <section className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col h-[680px]">
            <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100">
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <ShoppingBag size={18} className="text-emerald-600" />
                Productos del Catálogo
              </h2>
              <span className="text-xs font-bold text-slate-400">
                {productosFiltrados.length} ítems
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
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
              />
            </div>

            <div className="overflow-y-auto flex-1 pr-1 space-y-2.5">
              {productosFiltrados.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center text-slate-400 text-sm font-bold py-10">
                  No se encontraron productos
                </div>
              ) : (
                productosFiltrados.map((p) => {
                  const enCarrito = carrito.find((item) => item.id === p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => agregarAlCarrito(p)}
                      className="flex justify-between items-center w-full p-4 bg-slate-50/70 hover:bg-emerald-50/70 border border-slate-200/70 hover:border-emerald-200 rounded-2xl text-left transition cursor-pointer"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {p.nombre}
                          </span>
                          {enCarrito && (
                            <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                              {enCarrito.cantidad} en compra
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-semibold text-slate-500 mt-0.5 block">
                          Stock actual: {Number(p.stock_actual ?? 0)} · Últ.
                          compra: Bs {Number(p.precio_compra ?? 0).toFixed(2)}
                        </span>
                      </div>

                      <PlusCircle
                        size={20}
                        className="text-emerald-600 shrink-0"
                      />
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* COLUMNA DE DETALLE Y PAGO */}
          <section className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between h-[680px]">
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
                <h2 className="text-base font-black text-slate-900">
                  Detalle de Compra
                </h2>
                <span className="text-xs font-black px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                  {carrito.length} {carrito.length === 1 ? "producto" : "productos"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                <div className="sm:col-span-1">
                  <label className={labelClass}>
                    <span className="inline-flex items-center gap-1">
                      <Truck size={12} />
                      Proveedor
                    </span>
                  </label>
                  <select
                    className={inputClass}
                    value={proveedorSeleccionado}
                    onChange={(e) => setProveedorSeleccionado(e.target.value)}
                  >
                    <option value="">Seleccione...</option>
                    {proveedores.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 inline-flex items-center gap-1">
                      <Banknote size={13} className="text-emerald-600" />
                      Efectivo
                    </label>
                    {totalCompra > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setMontoEfectivo(Number(totalCompra.toFixed(2)));
                          setMontoQr(0);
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
                    className={inputClass}
                    value={montoEfectivo || ""}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onChange={(e) => setMontoEfectivo(Number(e.target.value))}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 inline-flex items-center gap-1">
                      <QrCode size={13} className="text-indigo-600" />
                      QR
                    </label>
                    {totalCompra > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setMontoQr(Number(totalCompra.toFixed(2)));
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
                    className={inputClass}
                    value={montoQr || ""}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onChange={(e) => setMontoQr(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="overflow-y-auto flex-1 space-y-2.5 pr-1">
                {carrito.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-slate-400 text-sm font-bold py-8">
                    Selecciona productos de la izquierda para armar la compra
                  </div>
                ) : (
                  carrito.map((item) => {
                    const subtotal =
                      Number(item.cantidad || 0) *
                      Number(item.costo_unitario || 0);
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-slate-900 truncate">
                            {item.nombre}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-black text-sm text-slate-900">
                              Bs {subtotal.toFixed(2)}
                            </span>
                            <button
                              type="button"
                              onClick={() => eliminarDelCarrito(item.id)}
                              className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                              title="Quitar producto"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                              Cantidad
                            </label>
                            <input
                              type="number"
                              min="1"
                              placeholder="Cant."
                              value={item.cantidad || ""}
                              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-sm font-bold text-slate-800 focus:border-emerald-500 outline-none"
                              onWheel={(e) =>
                                (e.target as HTMLInputElement).blur()
                              }
                              onChange={(e) =>
                                actualizarItem(
                                  item.id,
                                  "cantidad",
                                  Number(e.target.value)
                                )
                              }
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                              Costo Unitario (Bs)
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              value={item.costo_unitario || ""}
                              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-sm font-bold text-slate-800 focus:border-emerald-500 outline-none"
                              onWheel={(e) =>
                                (e.target as HTMLInputElement).blur()
                              }
                              onChange={(e) =>
                                actualizarItem(
                                  item.id,
                                  "costo_unitario",
                                  Number(e.target.value)
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Total Compra
                </span>
                <span className="text-3xl font-black text-slate-900">
                  Bs {totalCompra.toFixed(2)}
                </span>
              </div>

              {carrito.length > 0 && (
                <div className="flex items-center justify-between text-xs font-bold px-1">
                  <span className="text-slate-500">
                    Pagado: Bs {sumaPagos.toFixed(2)}
                  </span>
                  {Math.abs(diferenciaPago) <= 0.01 ? (
                    <span className="text-emerald-700 font-black">
                      ✓ Monto cuadrado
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
                disabled={procesando || !pagoCuadrado || !caja}
                onClick={finalizarCompra}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white py-3.5 rounded-2xl text-sm font-black inline-flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
              >
                <Check size={17} />
                {!caja
                  ? "Abre una caja para comprar"
                  : !proveedorSeleccionado
                  ? "Selecciona un proveedor"
                  : procesando
                  ? "Procesando..."
                  : "Confirmar Compra"}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}