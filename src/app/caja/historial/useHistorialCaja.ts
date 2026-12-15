"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import {
  CajaHistorialRow,
  DetalleCategoriaCaja,
  ProductoVendidoTurno,
  RESUMEN_VACIO,
  ResumenOperacionesTurno,
  normalizarNombreCategoria,
  resolverMetodoPago,
} from "./types";
import { PdfGeneradoResult, construirPdfTurno } from "./generarPdfTurno";

export function useHistorialCaja() {
  const [historial, setHistorial] = useState<CajaHistorialRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [cajaSeleccionada, setCajaSeleccionada] = useState<CajaHistorialRow | null>(null);
  const [detallesCategorias, setDetallesCategorias] = useState<DetalleCategoriaCaja[]>([]);
  const [resumenTurno, setResumenTurno] = useState<ResumenOperacionesTurno>(RESUMEN_VACIO);
  const [loadingDetalles, setLoadingDetalles] = useState(false);

  const [pdfPreview, setPdfPreview] = useState<PdfGeneradoResult | null>(null);
  const [generandoPdfId, setGenerandoPdfId] = useState<number | null>(null);

  useEffect(() => {
    cargarHistorial();
  }, []);

  useEffect(() => {
    return () => {
      if (pdfPreview?.url) {
        URL.revokeObjectURL(pdfPreview.url);
      }
    };
  }, [pdfPreview?.url]);

  const limpiarPreview = () => {
    setPdfPreview((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
  };

  const cargarHistorial = async () => {
    setLoading(true);
    setErrorMsg(null);

    const [{ data: cajasData, error: errorCajas }, { data: usuariosData, error: errorUsuarios }] =
      await Promise.all([
        supabase.from("caja").select("*").order("fecha_apertura", { ascending: false }),
        supabase.from("usuarios").select("id, nombre"),
      ]);

    if (errorCajas) {
      console.error("Error al cargar historial:", errorCajas.message, errorCajas);
      setErrorMsg(errorCajas.message);
      setHistorial([]);
      setLoading(false);
      return;
    }

    if (errorUsuarios) {
      console.warn("Error al cargar usuarios:", errorUsuarios.message);
    }

    const mapaUsuarios = new Map<string, string>(
      (usuariosData || []).map((u: any) => [String(u.id), u.nombre || "Desconocido"])
    );

    const filasConUsuario: CajaHistorialRow[] = (cajasData || []).map((c: any) => ({
      ...c,
      qr_inicial: Number(c.qr_inicial || 0),
      usuarios: {
        nombre: mapaUsuarios.get(String(c.responsable_id)) || "Desconocido",
      },
    }));

    setHistorial(filasConUsuario);
    setLoading(false);
  };

  const cargarDatosCompletosTurno = async (cajaId: number) => {
    const [catsRes, ventasRes, comprasRes, pagosRes] = await Promise.all([
      supabase.from("caja_categorias_cierre").select("*").eq("caja_id", cajaId),
      supabase
        .from("ventas")
        .select("id, total, monto_efectivo, monto_qr")
        .eq("caja_id", cajaId),
      supabase
        .from("compras")
        .select("total, monto_efectivo, monto_qr")
        .eq("caja_id", cajaId),
      supabase
        .from("pagos_creditos")
        .select("total, monto_efectivo, monto_qr")
        .eq("caja_id", cajaId),
    ]);

    const categorias = (catsRes.data as DetalleCategoriaCaja[]) || [];
    const ventas = ventasRes.data || [];
    const compras = comprasRes.data || [];
    const pagos = pagosRes.data || [];

    const mapaVentas = new Map<number, { total: number; efectivo: number; qr: number }>(
      ventas.map((v: any) => [
        Number(v.id),
        {
          total: Number(v.total || 0),
          efectivo: Number(v.monto_efectivo || 0),
          qr: Number(v.monto_qr || 0),
        },
      ])
    );

    const ventaIds = Array.from(mapaVentas.keys());
    let productosVendidos: ProductoVendidoTurno[] = [];

    if (ventaIds.length > 0) {
      const { data: detVentas, error: errorDet } = await supabase
        .from("detalle_ventas")
        .select("venta_id, cantidad, precio_unitario, productos ( nombre, categoria )")
        .in("venta_id", ventaIds);

      if (errorDet) {
        console.warn("Error al cargar detalle_ventas del turno:", errorDet.message);
      }

      const listaDetalles = detVentas || [];
      const totalDetallesPorVenta = new Map<number, number>();
      listaDetalles.forEach((d: any) => {
        const vid = Number(d.venta_id);
        const sub = Number(d.cantidad || 0) * Number(d.precio_unitario || 0);
        totalDetallesPorVenta.set(vid, (totalDetallesPorVenta.get(vid) || 0) + sub);
      });

      const agrupados = new Map<string, ProductoVendidoTurno>();

      listaDetalles.forEach((d: any) => {
        const prod = Array.isArray(d.productos) ? d.productos[0] : d.productos;
        const nombre = prod?.nombre || "Producto";
        const categoria = normalizarNombreCategoria(prod?.categoria);
        const cantidad = Number(d.cantidad || 0);
        const precioUnitario = Number(d.precio_unitario || 0);
        const subtotal = Number((cantidad * precioUnitario).toFixed(2));

        const vid = Number(d.venta_id);
        const ventaInfo = mapaVentas.get(vid);
        const baseVenta = totalDetallesPorVenta.get(vid) || ventaInfo?.total || 0;
        const proporcion = baseVenta > 0 ? subtotal / baseVenta : 0;

        const efItem = Number(((ventaInfo?.efectivo || 0) * proporcion).toFixed(2));
        const qrItem = Number(((ventaInfo?.qr || 0) * proporcion).toFixed(2));

        const clave = `${categoria.toLowerCase()}__${nombre.toLowerCase()}__${precioUnitario}`;
        const actual = agrupados.get(clave);

        if (actual) {
          actual.cantidad += cantidad;
          actual.subtotal = Number((actual.subtotal + subtotal).toFixed(2));
          actual.efectivo = Number((actual.efectivo + efItem).toFixed(2));
          actual.qr = Number((actual.qr + qrItem).toFixed(2));
          actual.metodoPago = resolverMetodoPago(actual.efectivo, actual.qr);
        } else {
          agrupados.set(clave, {
            nombre,
            categoria,
            cantidad,
            precioUnitario,
            subtotal,
            efectivo: efItem,
            qr: qrItem,
            metodoPago: resolverMetodoPago(efItem, qrItem),
          });
        }
      });

      productosVendidos = Array.from(agrupados.values()).sort(
        (a, b) =>
          a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre)
      );
    }

    const totalVentas = ventas.reduce((acc, v: any) => acc + Number(v.total || 0), 0);
    const totalCompras = compras.reduce((acc, c: any) => acc + Number(c.total || 0), 0);
    const totalCreditosCobrados = pagos.reduce((acc, p: any) => acc + Number(p.total || 0), 0);

    const efVentas = ventas.reduce((acc, v: any) => acc + Number(v.monto_efectivo || 0), 0);
    const qrVentas = ventas.reduce((acc, v: any) => acc + Number(v.monto_qr || 0), 0);

    const efPagos = pagos.reduce((acc, p: any) => acc + Number(p.monto_efectivo || 0), 0);
    const qrPagos = pagos.reduce((acc, p: any) => acc + Number(p.monto_qr || 0), 0);

    const efCompras = compras.reduce((acc, c: any) => acc + Number(c.monto_efectivo || 0), 0);
    const qrCompras = compras.reduce((acc, c: any) => acc + Number(c.monto_qr || 0), 0);

    const efectivoGeneradoTurno = Number((efVentas + efPagos - efCompras).toFixed(2));
    const qrGeneradoTurno = Number((qrVentas + qrPagos - qrCompras).toFixed(2));

    const resumen: ResumenOperacionesTurno = {
      ...RESUMEN_VACIO,
      cantidadVentas: ventas.length,
      totalVentas,
      cantidadCompras: compras.length,
      totalCompras,
      cantidadPagosCredito: pagos.length,
      totalCreditosCobrados,
      productosVendidos,
      efectivoGeneradoTurno,
      qrGeneradoTurno,
    } as ResumenOperacionesTurno;

    return { categorias, resumen };
  };

  const abrirModalTurno = async (
    caja: CajaHistorialRow,
    generarVistaPreviaAlAbrir: boolean
  ) => {
    limpiarPreview();
    setCajaSeleccionada(caja);
    setLoadingDetalles(true);
    setDetallesCategorias([]);
    setResumenTurno(RESUMEN_VACIO);

    const { categorias, resumen } = await cargarDatosCompletosTurno(caja.id);
    setDetallesCategorias(categorias);
    setResumenTurno(resumen);
    setLoadingDetalles(false);

    if (generarVistaPreviaAlAbrir) {
      setGenerandoPdfId(caja.id);
      try {
        const preview = await construirPdfTurno(caja, categorias, resumen);
        setPdfPreview(preview);
      } catch (err: any) {
        console.error("Error al generar vista previa PDF:", err);
        setErrorMsg(err?.message || "No se pudo preparar la vista previa del PDF.");
      } finally {
        setGenerandoPdfId(null);
      }
    }
  };

  const previsualizarPdfActual = async () => {
    if (!cajaSeleccionada) return;
    setGenerandoPdfId(cajaSeleccionada.id);
    setErrorMsg(null);
    try {
      limpiarPreview();
      const preview = await construirPdfTurno(
        cajaSeleccionada,
        detallesCategorias,
        resumenTurno
      );
      setPdfPreview(preview);
    } catch (err: any) {
      console.error("Error al previsualizar PDF:", err);
      setErrorMsg(err?.message || "No se pudo generar la vista previa del PDF.");
    } finally {
      setGenerandoPdfId(null);
    }
  };

  const cerrarModal = () => {
    limpiarPreview();
    setCajaSeleccionada(null);
  };

  return {
    historial,
    loading,
    errorMsg,
    cajaSeleccionada,
    detallesCategorias,
    resumenTurno,
    loadingDetalles,
    pdfPreview,
    generandoPdfId,
    cargarHistorial,
    abrirModalTurno,
    previsualizarPdfActual,
    cerrarModal,
  };
}