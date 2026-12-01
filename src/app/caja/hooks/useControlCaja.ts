"use client";

import { useEffect, useState, useRef } from "react";
// 1. Ruta corregida según tu estructura de carpetas (src/app/caja/hooks/ -> sube 3 niveles hasta src/)
import { supabase } from "../../../lib/supabase";
import { useReactToPrint } from "react-to-print";

export function useControlCaja() {
  const [caja, setCaja] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [compras, setCompras] = useState<any[]>([]);
  const [pagosCreditos, setPagosCreditos] = useState<any[]>([]);
  const [totalesPorCategoria, setTotalesPorCategoria] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cargandoAccion, setCargandoAccion] = useState(false);

  const [modalDetalleAbierto, setModalDetalleAbierto] = useState(false);
  const [modalVentasAbierto, setModalVentasAbierto] = useState(false);

  const componentRef = useRef<HTMLDivElement>(null);
  const handlePrint = useReactToPrint({ contentRef: componentRef });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data: cajaData } = await supabase
      .from("caja")
      .select(`*, usuarios ( nombre )`)
      .eq("responsable_id", user.id)
      .eq("estado", "abierta")
      .maybeSingle();

    if (cajaData) {
      const nombreResponsable = (cajaData.usuarios as any)?.nombre || "Usuario";

      const categoriasMap: {
        [key: string]: {
          efectivo: number;
          qr: number;
          inicial: number;
          compras: number;
        };
      } = {
        Bebidas: {
          efectivo: cajaData.inicial_bebidas || 0,
          qr: 0,
          inicial: cajaData.inicial_bebidas || 0,
          compras: 0,
        },
        Snacks: {
          efectivo: cajaData.inicial_snacks || 0,
          qr: 0,
          inicial: cajaData.inicial_snacks || 0,
          compras: 0,
        },
        Helados: {
          efectivo: cajaData.inicial_helados || 0,
          qr: 0,
          inicial: cajaData.inicial_helados || 0,
          compras: 0,
        },
        Vitrina: {
          efectivo: cajaData.inicial_otros || 0,
          qr: 0,
          inicial: cajaData.inicial_otros || 0,
          compras: 0,
        },
      };

      const normalizarCategoria = (cat: string) => {
        if (!cat) return "Vitrina";
        const catLower = cat.trim().toLowerCase();
        if (catLower === "otros" || catLower === "vitrina") return "Vitrina";
        const encontrada = Object.keys(categoriasMap).find(
          (k) => k.toLowerCase() === catLower
        );
        return encontrada || "Vitrina";
      };

      // 1. Ventas
      const { data: itemsData } = await supabase
        .from("detalle_ventas")
        .select(
          `cantidad, precio_unitario, ventas!inner ( id, caja_id, monto_efectivo, monto_qr ), productos ( nombre, categoria )`
        )
        .eq("ventas.caja_id", cajaData.id);

      const itemsConNombre =
        itemsData?.map((item: any) => {
          const subtotalItem =
            (item.cantidad || 0) * (item.precio_unitario || 0);
          const ventaPadre = item.ventas;

          const totalVentaPadre = itemsData
            .filter((i: any) => i.ventas?.id === ventaPadre?.id)
            .reduce(
              (acc: number, i: any) =>
                acc + (i.cantidad || 0) * (i.precio_unitario || 0),
              0
            );

          const proporcion =
            totalVentaPadre > 0 ? subtotalItem / totalVentaPadre : 0;

          return {
            ...item,
            nombreProducto:
              (item.productos as any)?.nombre || "Producto desconocido",
            categoria: (item.productos as any)?.categoria || "Sin categoría",
            subtotal: subtotalItem,
            monto_efectivo:
              (Number(ventaPadre?.monto_efectivo) || 0) * proporcion,
            monto_qr: (Number(ventaPadre?.monto_qr) || 0) * proporcion,
          };
        }) || [];

      // 2. Pagos de créditos (solo lo realmente cobrado en este pago)
      const { data: pagosCreditosData, error: errorPagos } = await supabase
        .from("pagos_creditos")
        .select(
          `id, total, monto_efectivo, monto_qr, credito_id, creditos ( id, detalle_creditos ( cantidad, precio_unitario, productos (nombre, categoria) ) )`
        )
        .eq("caja_id", cajaData.id);

      if (errorPagos) console.error("Error al cargar pagos:", errorPagos);

      const pagosDetallados: any[] = [];

      pagosCreditosData?.forEach((p: any) => {
        const montoPago = Number(p.total) || 0;
        if (montoPago <= 0) return;

        const efPago = Number(p.monto_efectivo) || 0;
        const qrPago = Number(p.monto_qr) || 0;

        const creditosRelacion = p.creditos;
        const listaCreditos = Array.isArray(creditosRelacion)
          ? creditosRelacion
          : creditosRelacion
          ? [creditosRelacion]
          : [];

        const todosLosDetalles: any[] = [];
        listaCreditos.forEach((cred: any) => {
          const dets = cred?.detalle_creditos;
          if (Array.isArray(dets)) todosLosDetalles.push(...dets);
          else if (dets) todosLosDetalles.push(dets);
        });

        // Buscamos si un único ítem del crédito coincide exactamente con el monto cobrado
        const detalleCoincidente = todosLosDetalles.find((d: any) => {
          const sub =
            Number((Number(d.cantidad) || 0) * (Number(d.precio_unitario) || 0));
          return Math.abs(sub - montoPago) < 0.01;
        });

        if (detalleCoincidente) {
          const catRaw =
            (detalleCoincidente.productos as any)?.categoria || "otros";
          const catNorm = normalizarCategoria(catRaw);

          categoriasMap[catNorm].efectivo += efPago;
          categoriasMap[catNorm].qr += qrPago;

          pagosDetallados.push({
            id: p.id,
            caja_id: cajaData.id,
            nombreProducto:
              (detalleCoincidente.productos as any)?.nombre ||
              `Pago de Crédito #${p.id}`,
            categoria: catRaw,
            monto: montoPago,
            monto_efectivo: efPago,
            monto_qr: qrPago,
          });
        } else {
          const catNorm = normalizarCategoria("otros");
          categoriasMap[catNorm].efectivo += efPago;
          categoriasMap[catNorm].qr += qrPago;

          pagosDetallados.push({
            id: p.id,
            caja_id: cajaData.id,
            nombreProducto: `Pago de Crédito #${p.id}`,
            categoria: "Créditos",
            monto: montoPago,
            monto_efectivo: efPago,
            monto_qr: qrPago,
          });
        }
      });

      const totalPagosCreditos = pagosDetallados.reduce(
        (acc: number, p: any) => acc + (Number(p.monto) || 0),
        0
      );

      // 3. Compras
      const { data: comprasData } = await supabase
        .from("detalle_compras")
        .select(
          `cantidad, costo_unitario, compras!inner ( id, caja_id, monto_efectivo, monto_qr ), productos ( nombre, categoria )`
        )
        .eq("compras.caja_id", cajaData.id);

      const comprasConNombre =
        comprasData?.map((item: any) => {
          const totalItem = (item.cantidad || 0) * (item.costo_unitario || 0);
          const compraPadre = item.compras;

          const totalCompraPadre = comprasData
            .filter((i: any) => i.compras?.id === compraPadre?.id)
            .reduce(
              (acc: number, i: any) =>
                acc + (i.cantidad || 0) * (i.costo_unitario || 0),
              0
            );

          const proporcion =
            totalCompraPadre > 0 ? totalItem / totalCompraPadre : 0;

          return {
            ...item,
            nombreProducto:
              (item.productos as any)?.nombre || "Compra externa",
            categoria: (item.productos as any)?.categoria || "Otros",
            totalItem,
            monto_efectivo:
              (Number(compraPadre?.monto_efectivo) || 0) * proporcion,
            monto_qr: (Number(compraPadre?.monto_qr) || 0) * proporcion,
          };
        }) || [];

      const sumaVentasDirectas = itemsConNombre.reduce(
        (acc: number, item: any) => acc + item.subtotal,
        0
      );
      const totalVentas = sumaVentasDirectas + totalPagosCreditos;
      const totalCompras = comprasConNombre.reduce(
        (acc: number, item: any) => acc + item.totalItem,
        0
      );

      // Totales de pago
      const ventasUnicasMap = new Map();
      itemsData?.forEach((item: any) => {
        if (item.ventas?.id) {
          ventasUnicasMap.set(item.ventas.id, {
            monto_efectivo: Number(item.ventas.monto_efectivo) || 0,
            monto_qr: Number(item.ventas.monto_qr) || 0,
          });
        }
      });

      let totalVentasEfectivo = 0;
      let totalVentasQR = 0;
      ventasUnicasMap.forEach((v) => {
        totalVentasEfectivo += v.monto_efectivo;
        totalVentasQR += v.monto_qr;
      });

      let totalPagosEfectivo = 0;
      let totalPagosQR = 0;
      pagosDetallados.forEach((p: any) => {
        totalPagosEfectivo += Number(p.monto_efectivo) || 0;
        totalPagosQR += Number(p.monto_qr) || 0;
      });

      const totalEfectivoGeneral = totalVentasEfectivo + totalPagosEfectivo;
      const totalQRGeneral = totalVentasQR + totalPagosQR;
      const efectivoRealEnCaja =
        (cajaData.monto_apertura || 0) + totalEfectivoGeneral - totalCompras;

      await supabase
        .from("caja")
        .update({
          total_efectivo: efectivoRealEnCaja,
          total_qr: totalQRGeneral,
        })
        .eq("id", cajaData.id);

      itemsData?.forEach((item: any) => {
        const cat = normalizarCategoria(item.productos?.categoria);
        const subtotal = (item.cantidad || 0) * (item.precio_unitario || 0);
        const ventaPadre = item.ventas;
        const totalVentaPadre = itemsData
          .filter((i: any) => i.ventas?.id === ventaPadre?.id)
          .reduce(
            (acc: number, i: any) =>
              acc + (i.cantidad || 0) * (i.precio_unitario || 0),
            0
          );

        if (totalVentaPadre > 0) {
          const proporcion = subtotal / totalVentaPadre;
          categoriasMap[cat].efectivo +=
            (Number(ventaPadre?.monto_efectivo) || 0) * proporcion;
          categoriasMap[cat].qr +=
            (Number(ventaPadre?.monto_qr) || 0) * proporcion;
        }
      });

      comprasData?.forEach((c: any) => {
        const cat = normalizarCategoria(c.productos?.categoria);
        const costoTotal = (c.cantidad || 0) * (c.costo_unitario || 0);
        categoriasMap[cat].efectivo -= costoTotal;
        categoriasMap[cat].compras += costoTotal;
      });

      setCaja({
        ...cajaData,
        totalVentas,
        totalCompras,
        totalPagosCreditos,
        totalVentasEfectivo: totalEfectivoGeneral,
        totalVentasQR: totalQRGeneral,
        efectivoReal: efectivoRealEnCaja,
        nombreResponsable,
      });

      setItems(itemsConNombre);
      setCompras(comprasConNombre);
      setPagosCreditos(pagosDetallados);
      setTotalesPorCategoria(
        Object.entries(categoriasMap).map(([nombre, val]) => ({
          nombre,
          efectivo: val.efectivo,
          qr: val.qr,
          total: val.efectivo + val.qr,
        }))
      );
    } else {
      setCaja(null);
    }
    setLoading(false);
  };

  const abrirCaja = async (iniciales: any) => {
    setCargandoAccion(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const totalApertura = Object.values(iniciales).reduce(
      (acc: number, val: any) => acc + (parseFloat(val) || 0),
      0
    );

    const { error } = await supabase.from("caja").insert([
      {
        responsable_id: user?.id,
        estado: "abierta",
        monto_apertura: totalApertura,
        total_efectivo: totalApertura,
        total_qr: 0,
        inicial_bebidas: parseFloat(iniciales.bebidas) || 0,
        inicial_snacks: parseFloat(iniciales.snacks) || 0,
        inicial_helados: parseFloat(iniciales.helados) || 0,
        inicial_otros: parseFloat(iniciales.otros) || 0,
      },
    ]);

    if (error) alert("Error: " + error.message);
    else {
      alert("Caja abierta");
      cargarDatos();
    }
    setCargandoAccion(false);
  };

  return {
    caja,
    items,
    compras,
    pagosCreditos,
    totalesPorCategoria,
    loading,
    cargandoAccion,
    modalDetalleAbierto,
    setModalDetalleAbierto,
    modalVentasAbierto,
    setModalVentasAbierto,
    componentRef,
    handlePrint,
    abrirCaja,
    cargarDatos,
  };
}