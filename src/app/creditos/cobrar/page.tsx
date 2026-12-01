"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  QrCode,
  Check,
  CheckSquare,
  Square,
  Calendar,
  Package,
} from "lucide-react";

interface ItemCreditoSelectable {
  key: string;
  creditoId: number;
  fechaCredito: string;
  detalleId?: number;
  productoId?: number;
  nombreProducto: string;
  categoria: string;
  cantidadTotal: number;
  cantidadCobrada: number;
  cantidadPendiente: number;
  precioUnitario: number;
  subtotal: number;
}

function CobrarContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nombreCliente = searchParams.get("cliente");

  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [items, setItems] = useState<ItemCreditoSelectable[]>([]);
  const [seleccionados, setSeleccionados] = useState<Record<string, boolean>>(
    {}
  );
  const [montoEfectivo, setMontoEfectivo] = useState<number>(0);
  const [montoQR, setMontoQR] = useState<number>(0);

  const cargarCreditosCliente = async () => {
    if (!nombreCliente) {
      setCargando(false);
      return;
    }

    setCargando(true);

    const { data, error } = await supabase
      .from("creditos")
      .select(
        `
        id,
        estado,
        total_credito,
        fecha_inicio,
        detalle_creditos(
          id,
          producto_id,
          cantidad,
          cantidad_cobrada,
          precio_unitario,
          productos(nombre, categoria)
        )
      `
      )
      .ilike("nombre_cliente", nombreCliente.trim())
      .in("estado", ["pendiente", "abonado"])
      .order("fecha_inicio", { ascending: true });

    if (!error && data) {
      const planos: ItemCreditoSelectable[] = [];
      const inicialSeleccionado: Record<string, boolean> = {};

      data.forEach((cred: any, cIdx: number) => {
        const detalles = cred.detalle_creditos || [];

        if (detalles.length > 0) {
          detalles.forEach((det: any, dIdx: number) => {
            const cantTotal = Number(det.cantidad || 0);
            const cantCobrada = Number(det.cantidad_cobrada || 0);
            const cantPendiente = Math.max(0, cantTotal - cantCobrada);
            const unit = Number(det.precio_unitario || 0);
            const subtotal = Number((cantPendiente * unit).toFixed(2));

            if (cantPendiente > 0 && subtotal > 0) {
              const key = `${cred.id}-${det.id ?? dIdx}`;
              planos.push({
                key,
                creditoId: Number(cred.id),
                fechaCredito: cred.fecha_inicio,
                detalleId: det.id ? Number(det.id) : undefined,
                productoId: det.producto_id ? Number(det.producto_id) : undefined,
                nombreProducto: det.productos?.nombre || "Producto",
                categoria: det.productos?.categoria || "otros",
                cantidadTotal: cantTotal,
                cantidadCobrada: cantCobrada,
                cantidadPendiente: cantPendiente,
                precioUnitario: unit,
                subtotal,
              });
              inicialSeleccionado[key] = false;
            }
          });
        } else {
          const saldoCred = Number(cred.total_credito || 0);
          if (saldoCred > 0) {
            const key = `${cred.id}-sin-detalle-${cIdx}`;
            planos.push({
              key,
              creditoId: Number(cred.id),
              fechaCredito: cred.fecha_inicio,
              nombreProducto: `Crédito #${cred.id}`,
              categoria: "otros",
              cantidadTotal: 1,
              cantidadCobrada: 0,
              cantidadPendiente: 1,
              precioUnitario: saldoCred,
              subtotal: Number(saldoCred.toFixed(2)),
            });
            inicialSeleccionado[key] = false;
          }
        }
      });

      setItems(planos);
      setSeleccionados(inicialSeleccionado);
    }

    setCargando(false);
  };

  useEffect(() => {
    cargarCreditosCliente();
  }, [nombreCliente]);

  const saldoPendienteTotal = useMemo(() => {
    return Number(
      items.reduce((sum, it) => sum + Number(it.subtotal || 0), 0).toFixed(2)
    );
  }, [items]);

  const itemsSeleccionados = useMemo(() => {
    return items.filter((it) => Boolean(seleccionados[it.key]));
  }, [items, seleccionados]);

  const totalSeleccionado = useMemo(() => {
    return Number(
      itemsSeleccionados
        .reduce((sum, it) => sum + Number(it.subtotal || 0), 0)
        .toFixed(2)
    );
  }, [itemsSeleccionados]);

  const totalCobrado = useMemo(() => {
    return Number(
      (Number(montoEfectivo || 0) + Number(montoQR || 0)).toFixed(2)
    );
  }, [montoEfectivo, montoQR]);

  const alternarItem = (item: ItemCreditoSelectable) => {
    const siguienteEstado = !seleccionados[item.key];
    const nextMap = {
      ...seleccionados,
      [item.key]: siguienteEstado,
    };
    setSeleccionados(nextMap);

    const nuevoTotalSel = Number(
      items
        .filter((it) => Boolean(nextMap[it.key]))
        .reduce((sum, it) => sum + Number(it.subtotal || 0), 0)
        .toFixed(2)
    );

    setMontoEfectivo(nuevoTotalSel > 0 ? nuevoTotalSel : 0);
    setMontoQR(0);
  };

  const seleccionarTodos = () => {
    const todosMarcados =
      items.length > 0 && items.every((it) => Boolean(seleccionados[it.key]));

    const nextMap: Record<string, boolean> = {};
    items.forEach((it) => {
      nextMap[it.key] = !todosMarcados;
    });
    setSeleccionados(nextMap);

    if (todosMarcados) {
      setMontoEfectivo(0);
      setMontoQR(0);
    } else {
      setMontoEfectivo(saldoPendienteTotal);
      setMontoQR(0);
    }
  };

  const realizarCobro = async () => {
    if (!nombreCliente) return;

    if (itemsSeleccionados.length === 0) {
      alert("Selecciona al menos un producto pendiente para cobrar.");
      return;
    }

    if (totalCobrado <= 0) {
      alert("El monto debe ser mayor a 0");
      return;
    }

    if (totalCobrado + 0.009 < totalSeleccionado) {
      alert(
        `El monto ingresado (Bs ${totalCobrado.toFixed(
          2
        )}) es menor al total de los ítems seleccionados (Bs ${totalSeleccionado.toFixed(
          2
        )}).`
      );
      return;
    }

    setProcesando(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data: cajaAbierta } = await supabase
        .from("caja")
        .select("id")
        .eq("responsable_id", user?.id)
        .eq("estado", "abierta")
        .single();

      if (!cajaAbierta) throw new Error("No hay caja abierta.");

      const efIngresado = Number(montoEfectivo || 0);
      const qrIngresado = Number(montoQR || 0);
      const primerCreditoId = itemsSeleccionados[0].creditoId;

      // 1. Registrar el pago en pagos_creditos
      const { error: errorPago } = await supabase
        .from("pagos_creditos")
        .insert([
          {
            credito_id: primerCreditoId,
            caja_id: cajaAbierta.id,
            total: totalCobrado,
            monto_efectivo: efIngresado,
            monto_qr: qrIngresado,
          },
        ]);
      if (errorPago) throw errorPago;

      // 2. Registrar en movimientos_caja SOLO los productos cobrados, repartiendo efectivo/QR según proporción
      const baseReparto = totalSeleccionado > 0 ? totalSeleccionado : totalCobrado;
      const movimientos = itemsSeleccionados.map((it) => {
        const proporcion = baseReparto > 0 ? it.subtotal / baseReparto : 0;
        const efItem = Number((efIngresado * proporcion).toFixed(2));
        const qrItem = Number((qrIngresado * proporcion).toFixed(2));

        return {
          tipo: "VENTA",
          categoria: it.categoria || "otros",
          monto: it.subtotal,
          usuario_id: user?.id,
          monto_efectivo: efItem,
          monto_qr: qrItem,
          caja_id: cajaAbierta.id,
        };
      });

      const { error: errorMov } = await supabase
        .from("movimientos_caja")
        .insert(movimientos);
      if (errorMov) throw errorMov;

      // 3. Actualizar cantidad_cobrada en detalle_creditos para los ítems cobrados
      for (const cobrado of itemsSeleccionados) {
        if (cobrado.detalleId != null) {
          const nuevaCantidadCobrada =
            cobrado.cantidadCobrada + cobrado.cantidadPendiente;
          const { error: errDet } = await supabase
            .from("detalle_creditos")
            .update({ cantidad_cobrada: nuevaCantidadCobrada })
            .eq("id", cobrado.detalleId);
          if (errDet) throw errDet;
        }
      }

      // 4. Recalcular saldo y estado de cada crédito afectado
      const idsCreditosAfectados = Array.from(
        new Set(itemsSeleccionados.map((it) => it.creditoId))
      );

      for (const credId of idsCreditosAfectados) {
        const itemsDelCredito = items.filter((it) => it.creditoId === credId);
        const itemsRestantes = itemsDelCredito.filter(
          (it) => !seleccionados[it.key]
        );

        const nuevoSaldoCredito = Number(
          itemsRestantes
            .reduce((acc, r) => acc + Number(r.subtotal || 0), 0)
            .toFixed(2)
        );

        if (nuevoSaldoCredito <= 0) {
          await supabase
            .from("creditos")
            .update({
              estado: "pagado",
              total_credito: 0,
              fecha_finalizacion: new Date().toISOString(),
            })
            .eq("id", credId);
        } else {
          await supabase
            .from("creditos")
            .update({
              estado: "abonado",
              total_credito: nuevoSaldoCredito,
            })
            .eq("id", credId);
        }
      }

      alert("Cobro registrado exitosamente");

      setSeleccionados({});
      setMontoEfectivo(0);
      setMontoQR(0);

      const quedanPendientes = items.some((it) => !seleccionados[it.key]);
      if (quedanPendientes) {
        await cargarCreditosCliente();
      } else {
        router.push("/creditos");
      }
    } catch (error: any) {
      alert("Error: " + error.message);
    } finally {
      setProcesando(false);
    }
  };

  if (!nombreCliente) {
    return (
      <div className="min-h-screen bg-slate-50/80 py-10 px-4">
        <div className="max-w-lg mx-auto bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm text-center">
          <p className="text-sm font-black text-rose-600">
            Error: Cliente no especificado.
          </p>
        </div>
      </div>
    );
  }

  const todosSeleccionados =
    items.length > 0 && items.every((it) => Boolean(seleccionados[it.key]));

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-2xl text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <ArrowLeft size={15} />
            Volver
          </button>
          <span className="text-xs font-black uppercase tracking-wider text-slate-400">
            Cobro por Producto o Crédito
          </span>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Cliente
                </p>
                <h1 className="text-2xl font-black text-slate-900 mt-0.5">
                  {nombreCliente}
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Saldo pendiente:{" "}
                  <span className="font-black text-slate-800">
                    Bs {saldoPendienteTotal.toFixed(2)}
                  </span>
                </p>
              </div>

              {items.length > 0 && (
                <button
                  type="button"
                  onClick={seleccionarTodos}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer shrink-0"
                >
                  {todosSeleccionados ? "Deseleccionar" : "Seleccionar todo"}
                </button>
              )}
            </div>

            {cargando ? (
              <p className="py-10 text-center text-sm font-bold text-slate-400">
                Cargando productos fiados...
              </p>
            ) : items.length === 0 ? (
              <p className="py-10 text-center text-sm font-bold text-slate-400">
                Este cliente no tiene productos pendientes de cobro.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {items.map((item) => {
                  const marcado = Boolean(seleccionados[item.key]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => alternarItem(item)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 cursor-pointer ${
                        marcado
                          ? "bg-indigo-50/80 border-indigo-300"
                          : "bg-slate-50/70 hover:bg-slate-100/80 border-slate-200/70"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 shrink-0 ${
                            marcado ? "text-indigo-600" : "text-slate-400"
                          }`}
                        >
                          {marcado ? (
                            <CheckSquare size={19} />
                          ) : (
                            <Square size={19} />
                          )}
                        </span>

                        <div className="min-w-0">
                          <p className="font-black text-sm text-slate-900 truncate flex items-center gap-1.5">
                            <Package
                              size={14}
                              className="text-slate-400 shrink-0"
                            />
                            <span>
                              {item.cantidadPendiente}× {item.nombreProducto}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 font-semibold mt-0.5 flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-1">
                              <Calendar size={12} />
                              {item.fechaCredito
                                ? new Date(
                                    item.fechaCredito
                                  ).toLocaleDateString("es-BO")
                                : "Sin fecha"}
                            </span>
                            <span>·</span>
                            <span>
                              Bs {item.precioUnitario.toFixed(2)} c/u
                            </span>
                            <span>·</span>
                            <span className="font-mono text-[11px] text-slate-400">
                              Fío #{item.creditoId}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`text-base font-black ${
                            marcado ? "text-indigo-700" : "text-slate-900"
                          }`}
                        >
                          Bs {item.subtotal.toFixed(2)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 text-center">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                Total Seleccionado ({itemsSeleccionados.length}{" "}
                {itemsSeleccionados.length === 1 ? "ítem" : "ítems"})
              </p>
              <p className="text-4xl font-black text-indigo-700 mt-1">
                Bs {totalSeleccionado.toFixed(2)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Banknote size={14} className="text-emerald-600" />
                    Efectivo
                  </span>
                  {totalSeleccionado > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMontoEfectivo(totalSeleccionado);
                        setMontoQR(0);
                      }}
                      className="text-[10px] font-black text-emerald-700 hover:underline cursor-pointer"
                    >
                      Todo
                    </button>
                  )}
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-base font-black text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                  value={montoEfectivo || ""}
                  onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  onChange={(e) => setMontoEfectivo(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <QrCode size={14} className="text-indigo-600" />
                    QR
                  </span>
                  {totalSeleccionado > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMontoQR(totalSeleccionado);
                        setMontoEfectivo(0);
                      }}
                      className="text-[10px] font-black text-indigo-700 hover:underline cursor-pointer"
                    >
                      Todo
                    </button>
                  )}
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-base font-black text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition"
                  value={montoQR || ""}
                  onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  onChange={(e) => setMontoQR(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-baseline justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                Total Ingresado
              </span>
              <span className="text-2xl font-black text-slate-900">
                Bs {totalCobrado.toFixed(2)}
              </span>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => router.back()}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3.5 px-4 rounded-2xl text-xs font-black transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={realizarCobro}
                disabled={procesando || itemsSeleccionados.length === 0}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3.5 px-4 rounded-2xl text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
              >
                <Check size={16} />
                {procesando ? "Procesando..." : "Confirmar Cobro"}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function CobrarPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50/80 flex items-center justify-center p-6 font-bold text-slate-500">
          Cargando...
        </div>
      }
    >
      <CobrarContent />
    </Suspense>
  );
}