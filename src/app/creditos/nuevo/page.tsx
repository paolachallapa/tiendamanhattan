"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  PlusCircle,
  Trash2,
  ShoppingBag,
  Check,
  ArrowLeft,
  User,
  Minus,
  Plus,
} from "lucide-react";

function NuevoCreditoContent() {
  const searchParams = useSearchParams();
  const clienteDesdeUrl = searchParams.get("cliente");
  const [nombreCliente, setNombreCliente] = useState("");
  const [clientesSugeridos, setClientesSugeridos] = useState<string[]>([]);
  const [productos, setProductos] = useState<any[]>([]);
  const [carrito, setCarrito] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [procesando, setProcesando] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (clienteDesdeUrl) {
      setNombreCliente(clienteDesdeUrl);
    }
  }, [clienteDesdeUrl]);

  useEffect(() => {
    const fetchData = async () => {
      const [prodRes, credRes] = await Promise.all([
        supabase
          .from("productos")
          .select("*")
          .gt("stock_actual", 0)
          .order("nombre", { ascending: true }),
        supabase.from("creditos").select("nombre_cliente"),
      ]);

      if (prodRes.data) {
        const productosConReferencia = prodRes.data.map((p) => ({
          ...p,
          stock_original: Number(p.stock_actual || 0),
        }));
        setProductos(productosConReferencia);
      }

      if (credRes.data) {
        const unicos = Array.from(
          new Set(
            credRes.data
              .map((c: any) => (c.nombre_cliente || "").trim())
              .filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b, "es"));
        setClientesSugeridos(unicos);
      }
    };

    fetchData();
  }, []);

  const actualizarCantidad = (id: string | number, delta: number) => {
    const itemEnCarrito = carrito.find((p) => p.id === id);
    const productoRef = productos.find((p) => p.id === id);

    if (!itemEnCarrito || !productoRef) return;

    const nuevaCantidadCarrito = Number(itemEnCarrito.cantidad || 0) + delta;

    if (nuevaCantidadCarrito < 1) return;
    if (nuevaCantidadCarrito > Number(productoRef.stock_original || 0)) {
      alert(
        `No hay suficiente stock disponible. Stock máximo: ${productoRef.stock_original}`
      );
      return;
    }

    setCarrito((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, cantidad: nuevaCantidadCarrito } : p
      )
    );

    setProductos((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              stock_actual:
                Number(p.stock_original || 0) - nuevaCantidadCarrito,
            }
          : p
      )
    );
  };

  const removerDelCarrito = (id: string | number) => {
    const productoRef = productos.find((p) => p.id === id);

    if (productoRef) {
      setProductos((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, stock_actual: p.stock_original } : p
        )
      );
    }

    setCarrito((prev) => prev.filter((p) => p.id !== id));
  };

  const agregarAlCarrito = (prod: any) => {
    const itemEnCarrito = carrito.find((p) => p.id === prod.id);

    if (!itemEnCarrito) {
      if (Number(prod.stock_actual || 0) > 0) {
        setCarrito((prev) => [...prev, { ...prod, cantidad: 1 }]);
        setProductos((prev) =>
          prev.map((p) =>
            p.id === prod.id
              ? { ...p, stock_actual: Number(p.stock_actual || 0) - 1 }
              : p
          )
        );
      }
    } else {
      if (Number(itemEnCarrito.cantidad || 0) < Number(prod.stock_original || 0)) {
        actualizarCantidad(prod.id, 1);
      } else {
        alert("Has alcanzado el límite del stock disponible para este producto.");
      }
    }
  };

  const totalCalculado = useMemo(() => {
    return carrito.reduce(
      (acc, p) => acc + Number(p.precio_venta || 0) * Number(p.cantidad || 0),
      0
    );
  }, [carrito]);

  const totalUnidades = useMemo(() => {
    return carrito.reduce((acc, p) => acc + Number(p.cantidad || 0), 0);
  }, [carrito]);

  const registrarCredito = async () => {
    const clienteLimpio = nombreCliente.trim();
    if (!clienteLimpio || carrito.length === 0) {
      alert("Completa el cliente y agrega productos");
      return;
    }

    setProcesando(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: credito, error: errCredito } = await supabase
      .from("creditos")
      .insert([
        {
          nombre_cliente: clienteLimpio,
          total_credito: totalCalculado,
          usuario_id: user?.id,
        },
      ])
      .select()
      .single();

    if (errCredito || !credito) {
      setProcesando(false);
      alert("Error al crear crédito");
      return;
    }

    const detalles = carrito.map((p) => ({
      credito_id: credito.id,
      producto_id: p.id,
      cantidad: Number(p.cantidad || 0),
      precio_unitario: Number(p.precio_venta || 0),
    }));

    const { error: errDetalles } = await supabase
      .from("detalle_creditos")
      .insert(detalles);

    if (errDetalles) {
      console.error("Error al guardar detalle de crédito:", errDetalles);
    }

    setProcesando(false);
    router.push("/creditos/lista");
  };

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return productos;
    return productos.filter((p) =>
      (p.nombre || "").toLowerCase().includes(q)
    );
  }, [productos, busqueda]);

  const puedeConfirmar =
    carrito.length > 0 && Boolean(nombreCliente.trim()) && !procesando;

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ENCABEZADO */}
        <header className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <a
              href="/creditos"
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-2xl text-xs font-black inline-flex items-center gap-1.5 transition shrink-0"
            >
              <ArrowLeft size={15} />
              Volver a Créditos
            </a>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900">
                Nuevo Fío
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Registra una nueva cuenta por cobrar con detalle de productos.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-4 py-2 rounded-2xl self-start md:self-auto">
            <ShoppingBag size={15} />
            <span>
              {carrito.length} {carrito.length === 1 ? "producto" : "productos"} ·{" "}
              {totalUnidades} {totalUnidades === 1 ? "unidad" : "unidades"}
            </span>
          </div>
        </header>

        {/* GRID PRINCIPAL */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA: CLIENTE + CATÁLOGO */}
          <div className="lg:col-span-6 space-y-6">
            <section className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm">
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <User size={14} className="text-indigo-600" />
                  Cliente
                </span>
              </label>
              <input
                list="clientes-frecuentes"
                className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition"
                placeholder="Escribe o selecciona el nombre del cliente"
                value={nombreCliente}
                onChange={(e) => setNombreCliente(e.target.value)}
              />
              <datalist id="clientes-frecuentes">
                {clientesSugeridos.map((cliente) => (
                  <option key={cliente} value={cliente} />
                ))}
              </datalist>
            </section>

            <section className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm flex flex-col h-[500px]">
              <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100">
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <ShoppingBag size={18} className="text-indigo-600" />
                  Productos Disponibles
                </h2>
                <span className="text-xs font-bold text-slate-400">
                  {productosFiltrados.length} disponibles
                </span>
              </div>

              <div className="relative mb-4">
                <Search
                  size={18}
                  className="text-slate-400 absolute left-4 top-1/2 -translate-y-1/2"
                />
                <input
                  type="text"
                  placeholder="Buscar producto por nombre..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition"
                />
              </div>

              <div className="overflow-y-auto flex-1 space-y-2.5 pr-1">
                {productosFiltrados.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-slate-400 text-sm font-bold py-8">
                    No se encontraron productos disponibles
                  </div>
                ) : (
                  productosFiltrados.map((p) => {
                    const stockDisp = Number(p.stock_actual || 0);
                    const sinStockDisponible = stockDisp <= 0;

                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={sinStockDisponible}
                        onClick={() => agregarAlCarrito(p)}
                        className={`flex justify-between items-center w-full p-3.5 rounded-2xl border text-left transition ${
                          sinStockDisponible
                            ? "bg-slate-100 border-slate-200/60 opacity-50 cursor-not-allowed"
                            : "bg-slate-50/70 hover:bg-indigo-50/70 border-slate-200/70 hover:border-indigo-200 cursor-pointer"
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900">
                              {p.nombre}
                            </span>
                            <span className="text-xs font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                              Bs {Number(p.precio_venta || 0).toFixed(2)}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-slate-500 mt-0.5 block">
                            Stock disponible:{" "}
                            <span className="text-slate-800 font-bold">
                              {stockDisp}
                            </span>
                          </span>
                        </div>
                        <PlusCircle
                          size={20}
                          className={`shrink-0 ${
                            sinStockDisponible
                              ? "text-slate-300"
                              : "text-indigo-600"
                          }`}
                        />
                      </button>
                    );
                  })
                )}
              </div>
            </section>
          </div>

          {/* COLUMNA DERECHA: DETALLE DEL FÍO */}
          <section className="lg:col-span-6 bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm flex flex-col justify-between h-[668px]">
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
                <h2 className="text-base font-black text-slate-900">
                  Productos en Fío
                </h2>
                <span className="bg-slate-100 text-slate-700 px-3 py-1 rounded-full text-xs font-black">
                  {carrito.length} {carrito.length === 1 ? "ítem" : "ítems"}
                </span>
              </div>

              <div className="overflow-y-auto flex-1 space-y-2.5 pr-1">
                {carrito.length > 0 ? (
                  carrito.map((p) => {
                    const productoRef = productos.find((prod) => prod.id === p.id);
                    const subtotal =
                      Number(p.precio_venta || 0) * Number(p.cantidad || 0);
                    const stockRestante = Number(productoRef?.stock_actual ?? 0);

                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200/70 p-3.5 rounded-2xl"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-slate-900 truncate">
                            {p.nombre}
                          </p>
                          <p className="text-xs font-semibold text-slate-500 mt-0.5">
                            Bs {Number(p.precio_venta || 0).toFixed(2)} c/u ·
                            Stock rest.:{" "}
                            <span className="font-bold text-slate-700">
                              {stockRestante}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="flex items-center bg-white rounded-xl border border-slate-200 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => actualizarCantidad(p.id, -1)}
                              className="px-2.5 py-1.5 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                              aria-label="Restar cantidad"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="px-2.5 font-black text-indigo-700 text-sm">
                              {p.cantidad}
                            </span>
                            <button
                              type="button"
                              onClick={() => actualizarCantidad(p.id, 1)}
                              className="px-2.5 py-1.5 hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                              aria-label="Sumar cantidad"
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          <div className="text-right min-w-[74px]">
                            <span className="font-black text-sm text-slate-900 block">
                              Bs {subtotal.toFixed(2)}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => removerDelCarrito(p.id)}
                            className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                            title="Quitar producto"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="h-full flex items-center justify-center text-center py-16 text-slate-400 text-sm font-bold">
                    No hay productos seleccionados en el fío.
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Total del Fío
                </span>
                <span className="text-3xl font-black text-indigo-700">
                  Bs {totalCalculado.toFixed(2)}
                </span>
              </div>

              <button
                type="button"
                onClick={registrarCredito}
                disabled={!puedeConfirmar}
                className={`w-full py-3.5 px-5 rounded-2xl font-black text-sm transition flex justify-between items-center shadow-sm ${
                  puedeConfirmar
                    ? "bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                }`}
              >
                <span>
                  {!nombreCliente.trim()
                    ? "Ingresa el nombre del cliente"
                    : carrito.length === 0
                    ? "Agrega al menos un producto"
                    : procesando
                    ? "Procesando..."
                    : "Confirmar Préstamo"}
                </span>
                <span className="bg-white/20 px-3.5 py-1 rounded-xl inline-flex items-center gap-1.5">
                  <Check size={16} />
                  Bs {totalCalculado.toFixed(2)}
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function NuevoCreditoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50/80 flex items-center justify-center p-6 font-bold text-slate-500">
          Cargando formulario...
        </div>
      }
    >
      <NuevoCreditoContent />
    </Suspense>
  );
}