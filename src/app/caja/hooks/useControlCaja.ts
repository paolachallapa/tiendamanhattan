"use client";

import { useEffect, useState, useRef } from "react";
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

      const inicialBebidas = Number(cajaData.inicial_bebidas) || 0;
      const inicialSnacks = Number(cajaData.inicial_snacks) || 0;
      const inicialHelados = Number(cajaData.inicial_helados) || 0;
      const inicialOtros = Number(cajaData.inicial_otros) || 0;

      // QR inicial fijo heredado al abrir el turno (fallback a total_qr solo en registros antiguos)
      const qrInicialTurno = Math.max(
        0,
        Number(
          cajaData.qr_inicial !== null && cajaData.qr_inicial !== undefined
            ? cajaData.qr_inicial
            : cajaData.total_qr
        ) || 0
      );

      const categoriasMap: {
        [key: string]: {
          efectivo: number;
          qr: number;
          inicial: number;
          compras: number;
        };
      } = {
        Bebidas: {
          efectivo: inicialBebidas,
          qr: 0,
          inicial: inicialBebidas,
          compras: 0,
        },
        Snacks: {
          efectivo: inicialSnacks,
          qr: 0,
          inicial: inicialSnacks,
          compras: 0,
        },
        Helados: {
          efectivo: inicialHelados,
          qr: 0,
          inicial: inicialHelados,
          compras: 0,
        },
        Vitrina: {
          efectivo: inicialOtros,
          qr: 0,
          inicial: inicialOtros,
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

      // 2. Pagos de créditos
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

        const detalleCoincidente = todosLosDetalles.find((d: any) => {
          const sub = Number(
            (Number(d.cantidad) || 0) * (Number(d.precio_unitario) || 0)
          );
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

      // Totales de pago generados en este turno
      const ventasUnicasMap = new Map();
      itemsData?.forEach((item: any) => {
        if (item.ventas?.id) {
          ventasUnicasMap.set(item.ventas.id, {
            monto_efectivo: Number(item.ventas.monto_efectivo) || 0,
            monto_qr: Number(item.ventas.monto_qr) || 0,
          });
        }
      });

      let ventasEfTurno = 0;
      let ventasQrTurno = 0;
      ventasUnicasMap.forEach((v) => {
        ventasEfTurno += v.monto_efectivo;
        ventasQrTurno += v.monto_qr;
      });

      let pagosEfTurno = 0;
      let pagosQrTurno = 0;
      pagosDetallados.forEach((p: any) => {
        pagosEfTurno += Number(p.monto_efectivo) || 0;
        pagosQrTurno += Number(p.monto_qr) || 0;
      });

      const comprasUnicasMap = new Map();
      comprasData?.forEach((item: any) => {
        if (item.compras?.id) {
          comprasUnicasMap.set(item.compras.id, {
            monto_efectivo: Number(item.compras.monto_efectivo) || 0,
            monto_qr: Number(item.compras.monto_qr) || 0,
          });
        }
      });

      let comprasEfTurno = 0;
      let comprasQrTurno = 0;
      comprasUnicasMap.forEach((c) => {
        comprasEfTurno += c.monto_efectivo;
        comprasQrTurno += c.monto_qr;
      });

      const qrGeneradoTurno = Number(
        (ventasQrTurno + pagosQrTurno - comprasQrTurno).toFixed(2)
      );
      const efectivoGeneradoTurno = Number(
        (ventasEfTurno + pagosEfTurno - comprasEfTurno).toFixed(2)
      );

      // monto_apertura representa el efectivo inicial del turno
      const montoAperturaNum = Number(cajaData.monto_apertura) || 0;
      const efectivoAperturaBase = Number(montoAperturaNum.toFixed(2));

      const efectivoRealEnCaja = Number(
        (efectivoAperturaBase + efectivoGeneradoTurno).toFixed(2)
      );

      // Siempre parte de qrInicialTurno (fijo) + qrGeneradoTurno (del turno)
      const qrTotalCalculado = Number(
        Math.max(0, qrInicialTurno + qrGeneradoTurno).toFixed(2)
      );

      const updatePayload: any = {};
      if (
        Math.abs(Number(cajaData.total_efectivo || 0) - efectivoRealEnCaja) >
        0.009
      ) {
        updatePayload.total_efectivo = efectivoRealEnCaja;
      }
      if (
        Math.abs(Number(cajaData.total_qr || 0) - qrTotalCalculado) > 0.009
      ) {
        updatePayload.total_qr = qrTotalCalculado;
      }
      if (
        cajaData.qr_inicial === null ||
        cajaData.qr_inicial === undefined
      ) {
        updatePayload.qr_inicial = qrInicialTurno;
      }

      if (Object.keys(updatePayload).length > 0) {
        await supabase.from("caja").update(updatePayload).eq("id", cajaData.id);
      }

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
        const compraPadre = c.compras;
        const totalCompraPadre = comprasData
          .filter((i: any) => i.compras?.id === compraPadre?.id)
          .reduce(
            (acc: number, i: any) =>
              acc + (i.cantidad || 0) * (i.costo_unitario || 0),
            0
          );
        const proporcion =
          totalCompraPadre > 0 ? costoTotal / totalCompraPadre : 0;

        categoriasMap[cat].efectivo -=
          (Number(compraPadre?.monto_efectivo) || 0) * proporcion;
        categoriasMap[cat].qr -=
          (Number(compraPadre?.monto_qr) || 0) * proporcion;
        categoriasMap[cat].compras += costoTotal;
      });

      setCaja({
        ...cajaData,
        qr_inicial: qrInicialTurno,
        total_qr: qrTotalCalculado,
        total_efectivo: efectivoRealEnCaja,
        totalVentas,
        totalCompras,
        totalPagosCreditos,
        totalVentasEfectivo: efectivoGeneradoTurno,
        totalVentasQR: qrGeneradoTurno,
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

    const bebidas = Math.max(0, Number(iniciales?.bebidas) || 0);
    const snacks = Math.max(0, Number(iniciales?.snacks) || 0);
    const helados = Math.max(0, Number(iniciales?.helados) || 0);
    const otros = Math.max(0, Number(iniciales?.otros) || 0);

    const totalCategorias = Number((bebidas + snacks + helados + otros).toFixed(2));
    const qrInicial = Math.max(0, Number(iniciales?.qrInicial) || 0);

    // Si viene efectivoInicial explícito (como desde FormularioApertura), se respeta tal cual;
    // si no viene definido, se usa totalCategorias como respaldo.
    const efectivoInicial = Number(
      (
        iniciales?.efectivoInicial !== undefined
          ? Math.max(0, Number(iniciales.efectivoInicial) || 0)
          : totalCategorias
      ).toFixed(2)
    );

    const payloadInsert: any = {
      responsable_id: user?.id,
      estado: "abierta",
      monto_apertura: efectivoInicial,
      qr_inicial: qrInicial,
      total_efectivo: efectivoInicial,
      total_qr: qrInicial,
      inicial_bebidas: efectivoInicial > 0 ? bebidas : 0,
      inicial_snacks: efectivoInicial > 0 ? snacks : 0,
      inicial_helados: efectivoInicial > 0 ? helados : 0,
      inicial_otros: efectivoInicial > 0 ? otros : 0,
    };

    if (iniciales?.planillaId !== undefined && iniciales?.planillaId !== null) {
      payloadInsert.planilla_id = iniciales.planillaId;
    }

    const { error } = await supabase.from("caja").insert([payloadInsert]);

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