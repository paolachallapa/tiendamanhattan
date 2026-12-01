"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  PlusCircle,
  ClipboardList,
  CircleDollarSign,
  Wallet,
  Clock,
  Trash2,
  X,
  Package,
  CheckCircle2,
} from "lucide-react";

export default function DirectorioCreditosPage() {
  const [creditos, setCreditos] = useState<any[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");
  const [busqueda, setBusqueda] = useState<string>("");
  const [esAdmin, setEsAdmin] = useState<boolean>(false);

  const [creditoSeleccionado, setCreditoSeleccionado] = useState<any>(null);
  const [detallesCredito, setDetallesCredito] = useState<any[]>([]);
  const [pagosDelCredito, setPagosDelCredito] = useState<any[]>([]);
  const [cargandoDetalle, setCargandoDetalle] = useState<boolean>(false);
  const [eliminandoItemId, setEliminandoItemId] = useState<
    string | number | null
  >(null);

  const router = useRouter();

  const verificarRolAdmin = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: userData, error } = await supabase
      .from("usuarios")
      .select("rol")
      .eq("id", user.id)
      .single();

    if (!error && userData?.rol === "admin") {
      setEsAdmin(true);
    }
  };

  const obtenerIdCredito = (item: any) => item?.credito_id ?? item?.id;

  const normalizarFilaCredito = (
    item: any,
    detallesDeCredito: any[],
    pagosDeCredito: any[],
    tieneCantidadCobrada: boolean
  ) => {
    const estadoOriginal = String(item.estado || "").toLowerCase();
    const totalPagosRegistrados = Number(
      pagosDeCredito
        .reduce((s: number, p: any) => s + Number(p.total || 0), 0)
        .toFixed(2)
    );

    let montoCobradoCalculado = 0;
    let saldoPendienteCalculado = 0;

    if (detallesDeCredito.length > 0) {
      let restantePago =
        totalPagosRegistrados > 0
          ? totalPagosRegistrados
          : Number(item.monto_abonado || 0);

      detallesDeCredito.forEach((d: any) => {
        const cantTotal = Number(d.cantidad || 0);
        const unit = Number(d.precio_unitario || 0);
        let cantCobrada = tieneCantidadCobrada
          ? Number(d.cantidad_cobrada || 0)
          : 0;

        if (!tieneCantidadCobrada && estadoOriginal === "pagado") {
          cantCobrada = cantTotal;
        } else if (!tieneCantidadCobrada && restantePago > 0 && unit > 0) {
          const cantCubierta = Math.min(
            cantTotal,
            Math.floor((restantePago + 0.009) / unit)
          );
          if (cantCubierta > 0) {
            cantCobrada = cantCubierta;
            restantePago = Number(
              Math.max(0, restantePago - cantCubierta * unit).toFixed(2)
            );
          }
        }

        cantCobrada = Math.min(cantTotal, Math.max(0, cantCobrada));
        const cantPendiente = Math.max(0, cantTotal - cantCobrada);

        montoCobradoCalculado += cantCobrada * unit;
        saldoPendienteCalculado += cantPendiente * unit;
      });

      montoCobradoCalculado = Number(montoCobradoCalculado.toFixed(2));
      saldoPendienteCalculado = Number(saldoPendienteCalculado.toFixed(2));
    } else {
      montoCobradoCalculado = Number(
        Math.max(totalPagosRegistrados, Number(item.monto_abonado || 0)).toFixed(
          2
        )
      );
      saldoPendienteCalculado =
        estadoOriginal === "pagado"
          ? 0
          : Number(Number(item.saldo_pendiente || 0).toFixed(2));
    }

    const tienePendientes = saldoPendienteCalculado > 0.009;
    const estadoNormalizado = !tienePendientes
      ? "pagado"
      : montoCobradoCalculado > 0
      ? "abonado"
      : "pendiente";

    // En la lista: si no hay saldo pendiente y ya hubo pago, total_credito refleja lo pagado
    const totalCreditoNormalizado = !tienePendientes
      ? Math.max(montoCobradoCalculado, Number(item.total_credito || 0))
      : Number(
          Math.max(
            Number(item.total_credito || 0),
            montoCobradoCalculado + saldoPendienteCalculado
          ).toFixed(2)
        );

    return {
      ...item,
      total_credito: Number(totalCreditoNormalizado.toFixed(2)),
      monto_abonado: montoCobradoCalculado,
      saldo_pendiente: tienePendientes ? saldoPendienteCalculado : 0,
      estado: estadoNormalizado,
    };
  };

  const cargarCreditos = async () => {
    setCargando(true);
    try {
      let query = supabase
        .from("vw_creditos_detalle")
        .select("*")
        .order("fecha_inicio", { ascending: false });

      const { data, error } = await query;
      if (error) throw error;

      const baseCreditos = data || [];
      const ids = baseCreditos
        .map((c: any) => obtenerIdCredito(c))
        .filter((id: any) => id !== undefined && id !== null);

      if (ids.length === 0) {
        setCreditos([]);
        return;
      }

      let tieneCantidadCobrada = false;
      const { error: probeError } = await supabase
        .from("detalle_creditos")
        .select("cantidad_cobrada")
        .limit(1);
      if (!probeError) {
        tieneCantidadCobrada = true;
      }

      const selectDet = tieneCantidadCobrada
        ? "id, credito_id, cantidad, cantidad_cobrada, precio_unitario"
        : "id, credito_id, cantidad, precio_unitario";

      const [{ data: todosDetalles }, { data: todosPagos }] = await Promise.all([
        supabase.from("detalle_creditos").select(selectDet).in("credito_id", ids),
        supabase.from("pagos_creditos").select("*").in("credito_id", ids),
      ]);

      const detallesPorCredito = new Map<string, any[]>();
      (todosDetalles || []).forEach((d: any) => {
        const key = String(d.credito_id);
        const arr = detallesPorCredito.get(key) || [];
        arr.push(d);
        detallesPorCredito.set(key, arr);
      });

      const pagosPorCredito = new Map<string, any[]>();
      (todosPagos || []).forEach((p: any) => {
        const key = String(p.credito_id);
        const arr = pagosPorCredito.get(key) || [];
        arr.push(p);
        pagosPorCredito.set(key, arr);
      });

      const normalizados = baseCreditos.map((c: any) => {
        const key = String(obtenerIdCredito(c));
        return normalizarFilaCredito(
          c,
          detallesPorCredito.get(key) || [],
          pagosPorCredito.get(key) || [],
          tieneCantidadCobrada
        );
      });

      const filtradosPorEstado =
        filtroEstado === "todos"
          ? normalizados
          : normalizados.filter(
              (c: any) => String(c.estado || "").toLowerCase() === filtroEstado
            );

      setCreditos(filtradosPorEstado);
    } catch (error: any) {
      console.error("Error al cargar créditos:", error?.message || error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    verificarRolAdmin();
  }, []);

  useEffect(() => {
    cargarCreditos();
  }, [filtroEstado]);

  const cargarDetalleCredito = async (
    creditoId: string | number,
    creditoItem?: any
  ) => {
    setCargandoDetalle(true);
    try {
      let tieneCantidadCobrada = false;
      const { error: probeError } = await supabase
        .from("detalle_creditos")
        .select("cantidad_cobrada")
        .limit(1);
      if (!probeError) {
        tieneCantidadCobrada = true;
      }

      const selectDet = tieneCantidadCobrada
        ? `
          id,
          producto_id,
          cantidad,
          cantidad_cobrada,
          precio_unitario,
          productos ( id, nombre )
        `
        : `
          id,
          producto_id,
          cantidad,
          precio_unitario,
          productos ( id, nombre )
        `;

      const { data: detData, error: errDet } = await supabase
        .from("detalle_creditos")
        .select(selectDet)
        .eq("credito_id", creditoId);

      if (errDet) {
        throw new Error(
          errDet.message ||
            errDet.details ||
            errDet.code ||
            "Error en detalle_creditos"
        );
      }

      let listaPagos: any[] = [];
      const { data: pagosData, error: errPagos } = await supabase
        .from("pagos_creditos")
        .select("*")
        .eq("credito_id", creditoId);

      if (!errPagos && Array.isArray(pagosData)) {
        listaPagos = pagosData;
      }
      setPagosDelCredito(listaPagos);

      const rawDetalles = detData || [];
      const totalPagadoRegistrado = Number(
        listaPagos
          .reduce((s: number, p: any) => s + Number(p.total || 0), 0)
          .toFixed(2)
      );
      const montoAbonadoCredito = Number(
        creditoItem?.monto_abonado ?? totalPagadoRegistrado ?? 0
      );
      let montoPagadoRestante =
        totalPagadoRegistrado > 0 ? totalPagadoRegistrado : montoAbonadoCredito;

      const normalizados = rawDetalles.map((d: any) => {
        const cantTotal = Number(d.cantidad || 0);
        const unit = Number(d.precio_unitario || 0);
        const subtotalTotal = Number((cantTotal * unit).toFixed(2));

        let cantCobrada = tieneCantidadCobrada
          ? Number(d.cantidad_cobrada || 0)
          : 0;

        if (
          !tieneCantidadCobrada &&
          String(creditoItem?.estado || "").toLowerCase() === "pagado"
        ) {
          cantCobrada = cantTotal;
        } else if (!tieneCantidadCobrada && montoPagadoRestante > 0 && unit > 0) {
          const cantCubierta = Math.min(
            cantTotal,
            Math.floor((montoPagadoRestante + 0.009) / unit)
          );
          if (cantCubierta > 0) {
            cantCobrada = cantCubierta;
            montoPagadoRestante = Number(
              Math.max(0, montoPagadoRestante - cantCubierta * unit).toFixed(2)
            );
          }
        }

        cantCobrada = Math.min(cantTotal, Math.max(0, cantCobrada));
        const cantPendiente = Math.max(0, cantTotal - cantCobrada);
        const montoCobrado = Number((cantCobrada * unit).toFixed(2));
        const montoPendiente = Number((cantPendiente * unit).toFixed(2));

        return {
          ...d,
          cantTotal,
          cantCobrada,
          cantPendiente,
          unit,
          subtotalTotal,
          montoCobrado,
          montoPendiente,
          pagadoCompleto: cantTotal > 0 && cantPendiente === 0,
        };
      });

      setDetallesCredito(normalizados);
    } catch (error: any) {
      console.error(
        "Error al cargar detalle del crédito:",
        error?.message || error
      );
      setDetallesCredito([]);
      setPagosDelCredito([]);
    } finally {
      setCargandoDetalle(false);
    }
  };

  const abrirDetalleCredito = async (item: any) => {
    const id = obtenerIdCredito(item);
    if (!id) return;
    setCreditoSeleccionado({ ...item, _id: id });
    await cargarDetalleCredito(id, item);
  };

  const devolverStockProducto = async (
    detalle: any,
    cantidadADevolver: number
  ) => {
    if (cantidadADevolver <= 0) return;

    const productoId = detalle?.producto_id ?? detalle?.productos?.id;
    if (!productoId) {
      throw new Error("El detalle no tiene producto_id asociado.");
    }

    const { data: prodActual, error: errProd } = await supabase
      .from("productos")
      .select("*")
      .eq("id", productoId)
      .single();

    if (errProd || !prodActual) {
      throw new Error(
        errProd?.message || "No se pudo consultar el producto en inventario."
      );
    }

    const posiblesCampos = ["stock", "cantidad", "existencias", "stock_actual"];
    const campoStock = posiblesCampos.find(
      (campo) => prodActual[campo] !== undefined && prodActual[campo] !== null
    );

    if (!campoStock) {
      throw new Error("No se encontró columna de stock en la tabla productos.");
    }

    const stockAnterior = Number(prodActual[campoStock] || 0);
    const nuevoStock = stockAnterior + cantidadADevolver;

    const { error: errUpdStock } = await supabase
      .from("productos")
      .update({ [campoStock]: nuevoStock })
      .eq("id", productoId);

    if (errUpdStock) {
      throw new Error(
        `No se pudo actualizar ${campoStock}: ${errUpdStock.message}`
      );
    }
  };

  const eliminarProductoDeCredito = async (detalle: any) => {
    if (!esAdmin) {
      alert("Solo un administrador puede eliminar productos de un préstamo.");
      return;
    }
    if (!creditoSeleccionado?._id || !detalle?.id) return;
    if (detalle.cantCobrada > 0) {
      alert(
        "Este producto ya fue cobrado y no se puede eliminar del préstamo."
      );
      return;
    }

    const nombreProd = detalle.productos?.nombre || "Producto";
    const cant = Number(detalle.cantPendiente ?? detalle.cantidad ?? 0);
    const unit = Number(detalle.precio_unitario || 0);
    const subtotalEliminado = Number((cant * unit).toFixed(2));

    if (
      !confirm(
        `¿Eliminar "${nombreProd}" (${cant}× · Bs ${subtotalEliminado.toFixed(
          2
        )}) de este préstamo? Se devolverá al stock.`
      )
    ) {
      return;
    }

    setEliminandoItemId(detalle.id);
    try {
      await devolverStockProducto(detalle, cant);

      const { error: errDelete } = await supabase
        .from("detalle_creditos")
        .delete()
        .eq("id", detalle.id);

      if (errDelete) throw errDelete;

      const restantes = detallesCredito.filter((d) => d.id !== detalle.id);

      const saldoPendienteRestante = Number(
        restantes
          .reduce(
            (sum, d) =>
              sum +
              Number(d.cantPendiente ?? 0) * Number(d.precio_unitario || 0),
            0
          )
          .toFixed(2)
      );

      const montoCobradoRestante = Number(
        restantes
          .reduce((sum, d) => sum + Number(d.montoCobrado || 0), 0)
          .toFixed(2)
      );

      const pagosPreviosTotal = Number(
        pagosDelCredito
          .reduce((sum, p) => sum + Number(p.total || 0), 0)
          .toFixed(2)
      );

      const montoPagadoConservado = Math.max(
        montoCobradoRestante,
        pagosPreviosTotal,
        Number(creditoSeleccionado?.monto_abonado || 0)
      );

      const nuevoTotalCredito =
        saldoPendienteRestante === 0 && montoPagadoConservado > 0
          ? montoPagadoConservado
          : Number((saldoPendienteRestante + montoPagadoConservado).toFixed(2));

      const updatePayload: Record<string, any> = {
        total_credito: nuevoTotalCredito,
      };

      if (saldoPendienteRestante === 0) {
        updatePayload.estado = "pagado";
        if (montoPagadoConservado > 0) {
          updatePayload.fecha_finalizacion = new Date().toISOString();
        }
      } else if (montoPagadoConservado > 0) {
        updatePayload.estado = "abonado";
      }

      const { error: errUpdate } = await supabase
        .from("creditos")
        .update(updatePayload)
        .eq("id", creditoSeleccionado._id);

      if (errUpdate) throw errUpdate;

      setDetallesCredito(restantes);
      setCreditoSeleccionado((prev: any) =>
        prev
          ? {
              ...prev,
              total_credito: updatePayload.total_credito,
              saldo_pendiente: saldoPendienteRestante,
              estado: updatePayload.estado || prev.estado,
            }
          : null
      );

      await cargarCreditos();
    } catch (error: any) {
      console.error("Error al eliminar producto del préstamo:", error);
      alert("No se pudo completar la operación: " + (error?.message || error));
    } finally {
      setEliminandoItemId(null);
    }
  };

  const creditosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return creditos;
    return creditos.filter((c) => {
      const cliente = String(c.nombre_cliente || "").toLowerCase();
      const productos = String(c.productos_llevados || "").toLowerCase();
      return cliente.includes(q) || productos.includes(q);
    });
  }, [creditos, busqueda]);

  const resumen = useMemo(() => {
    return creditosFiltrados.reduce(
      (acc, item) => {
        acc.totalCredito += Number(item.total_credito || 0);
        acc.abonado += Number(item.monto_abonado || 0);
        acc.saldoPendiente += Number(item.saldo_pendiente || 0);
        return acc;
      },
      { totalCredito: 0, abonado: 0, saldoPendiente: 0 }
    );
  }, [creditosFiltrados]);

  const totalCobradoModal = useMemo(() => {
    const sumaItems = detallesCredito.reduce(
      (s, d) => s + Number(d.montoCobrado || 0),
      0
    );
    if (sumaItems > 0) return Number(sumaItems.toFixed(2));
    const sumaPagos = pagosDelCredito.reduce(
      (s, p) => s + Number(p.total || 0),
      0
    );
    if (sumaPagos > 0) return Number(sumaPagos.toFixed(2));
    return Number(creditoSeleccionado?.monto_abonado || 0);
  }, [detallesCredito, pagosDelCredito, creditoSeleccionado]);

  const saldoPendienteModal = useMemo(() => {
    if (detallesCredito.length > 0) {
      return Number(
        detallesCredito
          .reduce((s, d) => s + Number(d.montoPendiente || 0), 0)
          .toFixed(2)
      );
    }
    return Number(creditoSeleccionado?.saldo_pendiente ?? 0);
  }, [detallesCredito, creditoSeleccionado]);

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ENCABEZADO */}
        <header className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-2xl text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
            >
              <ArrowLeft size={15} />
              Volver
            </button>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900">
                Directorio de Créditos
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Haz clic en un registro para ver los productos pagados y
                pendientes del préstamo.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            <div className="bg-indigo-50 border border-indigo-200/70 text-indigo-700 px-4 py-2 rounded-2xl text-xs font-black inline-flex items-center gap-1.5">
              <ClipboardList size={15} />
              <span>{creditosFiltrados.length} registros</span>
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

        {/* RESUMEN */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                Total en Créditos
              </p>
              <p className="text-2xl font-black text-slate-900 mt-1">
                Bs {resumen.totalCredito.toFixed(2)}
              </p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
              <CircleDollarSign size={20} />
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-blue-700">
                Total Abonado
              </p>
              <p className="text-2xl font-black text-blue-700 mt-1">
                Bs {resumen.abonado.toFixed(2)}
              </p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-blue-50 border border-blue-200/70 text-blue-700 flex items-center justify-center shrink-0">
              <Wallet size={20} />
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-amber-700">
                Saldo Pendiente
              </p>
              <p className="text-2xl font-black text-amber-700 mt-1">
                Bs {resumen.saldoPendiente.toFixed(2)}
              </p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-700 flex items-center justify-center shrink-0">
              <Clock size={20} />
            </div>
          </div>
        </section>

        {/* FILTROS, BUSCADOR Y TABLA CON SCROLL */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex gap-1.5 bg-slate-100 p-1.5 rounded-2xl overflow-x-auto">
              {["todos", "pendiente", "abonado", "pagado"].map((est) => (
                <button
                  key={est}
                  type="button"
                  onClick={() => setFiltroEstado(est)}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
                    filtroEstado === est
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {est}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-80">
              <Search
                size={18}
                className="text-slate-400 absolute left-4 top-1/2 -translate-y-1/2"
              />
              <input
                type="text"
                placeholder="Buscar cliente o producto..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition"
              />
            </div>
          </div>

          {cargando ? (
            <div className="p-12 text-center text-slate-400 font-bold text-sm">
              Cargando créditos...
            </div>
          ) : creditosFiltrados.length === 0 ? (
            <div className="p-12 text-center text-slate-400 font-bold text-sm">
              No se encontraron registros de créditos.
            </div>
          ) : (
            <div className="max-h-[480px] overflow-auto rounded-2xl border border-slate-200/80">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200/80 text-[11px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Cliente</th>
                    <th className="px-5 py-4">Productos</th>
                    <th className="px-5 py-4 text-right">Total Crédito</th>
                    <th className="px-5 py-4 text-right">Abonado</th>
                    <th className="px-5 py-4 text-right">Saldo Pendiente</th>
                    <th className="px-5 py-4 text-center">Estado</th>
                    <th className="px-6 py-4 text-right">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm bg-white">
                  {creditosFiltrados.map((item, idx) => {
                    const estado = String(item.estado || "").toLowerCase();
                    const fechaTexto = item.fecha_inicio
                      ? new Date(item.fecha_inicio).toLocaleDateString("es-BO")
                      : "Sin fecha";
                    const idFila = obtenerIdCredito(item) ?? idx;

                    return (
                      <tr
                        key={idFila}
                        onClick={() => abrirDetalleCredito(item)}
                        className="hover:bg-indigo-50/40 cursor-pointer transition"
                      >
                        <td className="px-6 py-4 font-bold text-slate-900 whitespace-nowrap">
                          {item.nombre_cliente || "Sin nombre"}
                        </td>
                        <td
                          className="px-5 py-4 text-xs font-medium text-slate-600 max-w-xs truncate"
                          title={item.productos_llevados || "Sin detalles"}
                        >
                          {item.productos_llevados || "Sin detalles"}
                        </td>
                        <td className="px-5 py-4 font-black text-slate-900 text-right whitespace-nowrap">
                          Bs {Number(item.total_credito || 0).toFixed(2)}
                        </td>
                        <td className="px-5 py-4 font-bold text-blue-700 text-right whitespace-nowrap">
                          Bs {Number(item.monto_abonado || 0).toFixed(2)}
                        </td>
                        <td className="px-5 py-4 font-black text-amber-700 text-right whitespace-nowrap">
                          Bs {Number(item.saldo_pendiente || 0).toFixed(2)}
                        </td>
                        <td className="px-5 py-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                              estado === "pagado"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                                : estado === "abonado"
                                ? "bg-blue-50 text-blue-700 border-blue-200/80"
                                : "bg-amber-50 text-amber-700 border-amber-200/80"
                            }`}
                          >
                            {item.estado || "pendiente"}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs font-bold text-slate-500 text-right whitespace-nowrap">
                          {fechaTexto}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* MODAL DE PRODUCTOS DEL PRÉSTAMO */}
        {creditoSeleccionado && (
          <div
            onClick={() => setCreditoSeleccionado(null)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white p-6 sm:p-8 rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200/80 space-y-5"
            >
              <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
                    Préstamo #{creditoSeleccionado._id}
                  </span>
                  <h2 className="font-black text-xl text-slate-900 mt-2">
                    {creditoSeleccionado.nombre_cliente || "Cliente"}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Detalle de productos cobrados y pendientes en este préstamo.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setCreditoSeleccionado(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {cargandoDetalle ? (
                  <p className="text-center text-xs font-bold text-slate-400 py-6">
                    Cargando productos del crédito...
                  </p>
                ) : detallesCredito.length === 0 ? (
                  <p className="text-center text-xs font-bold text-slate-400 py-6">
                    No hay productos pendientes en este préstamo.
                  </p>
                ) : (
                  detallesCredito.map((det) => {
                    const cantTotal = Number(det.cantTotal ?? det.cantidad ?? 0);
                    const cantCobrada = Number(det.cantCobrada ?? 0);
                    const cantPendiente = Number(
                      det.cantPendiente ?? Math.max(0, cantTotal - cantCobrada)
                    );
                    const unit = Number(det.precio_unitario || 0);
                    const montoCobrado = Number(det.montoCobrado || 0);
                    const montoPendiente = Number(det.montoPendiente || 0);
                    const pagadoCompleto = Boolean(det.pagadoCompleto);

                    return (
                      <div
                        key={det.id}
                        className={`flex items-center justify-between gap-3 py-3 px-4 rounded-2xl border ${
                          pagadoCompleto
                            ? "bg-emerald-50/60 border-emerald-200/80"
                            : "bg-slate-50 border-slate-200/70"
                        }`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`font-bold text-sm truncate flex items-center gap-1.5 ${
                              pagadoCompleto
                                ? "text-emerald-900 line-through"
                                : "text-slate-900"
                            }`}
                          >
                            {pagadoCompleto ? (
                              <CheckCircle2
                                size={15}
                                className="text-emerald-600 shrink-0"
                              />
                            ) : (
                              <Package
                                size={14}
                                className="text-slate-400 shrink-0"
                              />
                            )}
                            <span>{det.productos?.nombre || "Producto"}</span>
                          </p>

                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className="text-xs font-semibold text-slate-500">
                              {cantTotal} × Bs {unit.toFixed(2)}
                            </span>
                            {pagadoCompleto ? (
                              <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                                Pagado: Bs {montoCobrado.toFixed(2)}
                              </span>
                            ) : cantCobrada > 0 ? (
                              <span className="text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                                Cobrado {cantCobrada}/{cantTotal} (Bs{" "}
                                {montoCobrado.toFixed(2)})
                              </span>
                            ) : (
                              <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                                Pendiente
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <span className="font-black text-sm text-slate-900 block">
                              Bs{" "}
                              {(pagadoCompleto
                                ? montoCobrado
                                : montoPendiente
                              ).toFixed(2)}
                            </span>
                            {!pagadoCompleto && montoCobrado > 0 && (
                              <span className="text-[10px] font-bold text-emerald-700 block">
                                Pagado: Bs {montoCobrado.toFixed(2)}
                              </span>
                            )}
                          </div>

                          {esAdmin && cantCobrada === 0 && (
                            <button
                              type="button"
                              disabled={eliminandoItemId === det.id}
                              onClick={() => eliminarProductoDeCredito(det)}
                              className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white disabled:opacity-40 transition cursor-pointer"
                              title="Eliminar producto del préstamo y devolver stock"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-2">
                <div className="flex items-baseline justify-between text-xs font-bold text-emerald-700">
                  <span>Total Pagado en este Préstamo</span>
                  <span>Bs {totalCobradoModal.toFixed(2)}</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                    Saldo Pendiente
                  </span>
                  <span className="text-2xl font-black text-indigo-700">
                    Bs {saldoPendienteModal.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}