import { supabase } from "../../../../lib/supabase";

export interface ItemInventarioPlanilla {
  producto_id: number;
  nombre: string;
  categoria: string;
  vendidos: number;
  comprados: number;
  stockInicialEst: number;
  stockActual: number;
  stockMinimo: number;
  estado: "SIN STOCK" | "STOCK BAJO" | "OK";
}

export async function obtenerInventarioPlanilla(
  cajaIds: number[]
): Promise<{
  items: ItemInventarioPlanilla[];
  sinStock: ItemInventarioPlanilla[];
}> {
  const { data: productos, error: errProd } = await supabase
    .from("productos")
    .select("id, nombre, categoria, stock_actual, stock_minimo")
    .order("nombre", { ascending: true });

  if (errProd || !productos) {
    return { items: [], sinStock: [] };
  }

  const vendidosMap = new Map<number, number>();
  const compradosMap = new Map<number, number>();

  if (cajaIds.length > 0) {
    const { data: ventasRows } = await supabase
      .from("ventas")
      .select("id")
      .in("caja_id", cajaIds);

    const ventaIds = (ventasRows || []).map((v: any) => Number(v.id));

    if (ventaIds.length > 0) {
      const { data: detVentas } = await supabase
        .from("detalle_ventas")
        .select("producto_id, cantidad")
        .in("venta_id", ventaIds);

      for (const dv of detVentas || []) {
        const pid = Number(dv.producto_id);
        vendidosMap.set(
          pid,
          (vendidosMap.get(pid) || 0) + Number(dv.cantidad || 0)
        );
      }
    }

    const { data: comprasRows } = await supabase
      .from("compras")
      .select("id")
      .in("caja_id", cajaIds);

    const compraIds = (comprasRows || []).map((c: any) => Number(c.id));

    if (compraIds.length > 0) {
      const { data: detCompras } = await supabase
        .from("detalle_compras")
        .select("producto_id, cantidad")
        .in("compra_id", compraIds);

      for (const dc of detCompras || []) {
        const pid = Number(dc.producto_id);
        compradosMap.set(
          pid,
          (compradosMap.get(pid) || 0) + Number(dc.cantidad || 0)
        );
      }
    }
  }

  const items: ItemInventarioPlanilla[] = productos.map((p: any) => {
    const pid = Number(p.id);
    const vendidos = vendidosMap.get(pid) || 0;
    const comprados = compradosMap.get(pid) || 0;
    const stockActual = Number(p.stock_actual ?? 0);
    const stockMinimo = Number(p.stock_minimo ?? 5);
    const stockInicialEst = Math.max(0, stockActual + vendidos - comprados);

    let estado: ItemInventarioPlanilla["estado"] = "OK";
    if (stockActual <= 0) estado = "SIN STOCK";
    else if (stockActual <= stockMinimo) estado = "STOCK BAJO";

    return {
      producto_id: pid,
      nombre: p.nombre || "Producto",
      categoria: p.categoria || "Otros",
      vendidos,
      comprados,
      stockInicialEst,
      stockActual,
      stockMinimo,
      estado,
    };
  });

  // Prioriza productos que se movieron en el periodo o que están sin stock / stock bajo
  const relevantes = items.filter(
    (i) => i.vendidos > 0 || i.comprados > 0 || i.estado !== "OK"
  );

  const sinStock = items.filter((i) => i.stockActual <= 0);

  return {
    items: relevantes.length > 0 ? relevantes : items,
    sinStock,
  };
}