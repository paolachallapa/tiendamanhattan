"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";

function canonizarCategoriaCierre(nombreRaw: string): string {
  const limpio = String(nombreRaw || "Otros").trim();
  const lower = limpio.toLowerCase();
  if (lower === "vitrina" || lower === "otros") return "Otros";
  if (lower === "bebidas") return "Bebidas";
  if (lower === "snacks") return "Snacks";
  if (lower === "helados") return "Helados";
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

export default function CierreCaja({
  cajaId,
  totalEsperado,
  totalesPorCategoria,
  totalEfectivoFinal,
  totalQrFinal,
  onCierreExitoso,
}: {
  cajaId: number;
  totalEsperado: number;
  totalesPorCategoria: Array<{
    nombre: string;
    efectivo: number;
    qr: number;
    total: number;
  }>;
  totalEfectivoFinal?: number;
  totalQrFinal?: number;
  onCierreExitoso: () => void;
}) {
  const [montoCierre, setMontoCierre] = useState("");
  const [cargando, setCargando] = useState(false);
  const [modal, setModal] = useState<{
    texto: string;
    tipo: "error" | "exito";
  } | null>(null);

  const qrNum =
    typeof totalQrFinal === "number" && Number.isFinite(totalQrFinal)
      ? Number(totalQrFinal.toFixed(2))
      : 0;

  const efNum =
    typeof totalEfectivoFinal === "number" &&
    Number.isFinite(totalEfectivoFinal)
      ? Number(totalEfectivoFinal.toFixed(2))
      : Number(totalEsperado || 0);

  const totalReferenciaConQr = Number((efNum + qrNum).toFixed(2));

  const handleCerrarCaja = async () => {
    if (cargando) return;
    setModal(null);

    if (!montoCierre.trim()) {
      setModal({
        texto: "Por favor, ingresa el monto final en caja.",
        tipo: "error",
      });
      return;
    }

    const montoIngresado = Number(montoCierre);
    if (!Number.isFinite(montoIngresado) || montoIngresado < 0) {
      setModal({
        texto: "Ingresa un monto numérico válido igual o mayor a 0.",
        tipo: "error",
      });
      return;
    }

    setCargando(true);

    const montoCierreConQr = Number((montoIngresado + qrNum).toFixed(2));

    const payloadCaja: Record<string, any> = {
      estado: "cerrada",
      monto_cierre: montoCierreConQr,
      fecha_cierre: new Date().toISOString(),
    };

    if (
      typeof totalEfectivoFinal === "number" &&
      Number.isFinite(totalEfectivoFinal)
    ) {
      payloadCaja.total_efectivo = Number(totalEfectivoFinal.toFixed(2));
    }

    if (typeof totalQrFinal === "number" && Number.isFinite(totalQrFinal)) {
      payloadCaja.total_qr = Number(totalQrFinal.toFixed(2));
    }

    const { error: errorCaja } = await supabase
      .from("caja")
      .update(payloadCaja)
      .eq("id", cajaId);

    if (errorCaja) {
      setModal({
        texto: "Error al cerrar caja: " + errorCaja.message,
        tipo: "error",
      });
      setCargando(false);
      return;
    }

    if (Array.isArray(totalesPorCategoria) && totalesPorCategoria.length > 0) {
      const mapaCategorias = new Map<
        string,
        {
          caja_id: number;
          categoria: string;
          efectivo: number;
          qr: number;
          total: number;
        }
      >();

      for (const cat of totalesPorCategoria) {
        const categoriaCanon = canonizarCategoriaCierre(cat.nombre);
        const key = categoriaCanon.toLowerCase();
        const ef = Number(cat.efectivo || 0);
        const qr = Number(cat.qr || 0);
        const tot =
          cat.total !== undefined && cat.total !== null
            ? Number(cat.total) || 0
            : ef + qr;

        const actual = mapaCategorias.get(key) || {
          caja_id: cajaId,
          categoria: categoriaCanon,
          efectivo: 0,
          qr: 0,
          total: 0,
        };

        mapaCategorias.set(key, {
          caja_id: cajaId,
          categoria: categoriaCanon,
          efectivo: Number((actual.efectivo + ef).toFixed(2)),
          qr: Number((actual.qr + qr).toFixed(2)),
          total: Number((actual.total + tot).toFixed(2)),
        });
      }

      const registrosCategorias = Array.from(mapaCategorias.values());

      const { error: errorCategorias } = await supabase
        .from("caja_categorias_cierre")
        .insert(registrosCategorias);

      if (errorCategorias) {
        console.error("Error detallado al guardar categorías:", errorCategorias);
        setModal({
          texto:
            "Caja cerrada, pero hubo un error al guardar categorías: " +
            errorCategorias.message,
          tipo: "error",
        });
        setCargando(false);
        return;
      }
    }

    const diferencia = Number((montoIngresado - efNum).toFixed(2));
    const mensajeCuadre =
      Math.abs(diferencia) < 0.01
        ? "¡Caja cerrada correctamente y cuadrada!"
        : `¡Caja cerrada! Diferencia registrada: ${
            diferencia > 0 ? "+" : ""
          }Bs${diferencia.toFixed(2)} (se reflejará en la planilla).`;

    setModal({ texto: mensajeCuadre, tipo: "exito" });
    setCargando(false);
  };

  const cerrarModal = () => {
    const fueExito = modal?.tipo === "exito";
    setModal(null);
    if (fueExito) {
      setMontoCierre("");
      onCierreExitoso();
    }
  };

  return (
    <div className="bg-white p-8 rounded-3xl shadow-xl border-2 border-rose-100 relative">
      <h2 className="text-2xl font-black mb-2 text-rose-600">Cerrar Caja</h2>
      <p className="text-xs text-gray-500 mb-1 font-bold">
        Esperado en Sistema:{" "}
        <span className="text-indigo-900 font-black">
          Bs{efNum.toFixed(2)}
        </span>
      </p>
     

      <input
        type="number"
        step="0.01"
        min="0"
        disabled={cargando}
        onWheel={(e) => (e.target as HTMLInputElement).blur()}
        className="w-full bg-gray-100 p-4 rounded-2xl mb-4 font-bold focus:outline-none focus:ring-2 focus:ring-rose-500"
        placeholder="Monto final en caja..."
        value={montoCierre}
        onChange={(e) => setMontoCierre(e.target.value)}
      />

      <button
        type="button"
        onClick={handleCerrarCaja}
        disabled={cargando}
        className="w-full bg-rose-600 text-white py-4 rounded-2xl font-black hover:bg-rose-700 transition disabled:opacity-50 shadow-lg shadow-rose-100 cursor-pointer"
      >
        {cargando ? "Procesando..." : "Confirmar Cierre"}
      </button>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl border border-gray-100 text-center transform transition-all scale-100">
            <div
              className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center text-3xl shadow-inner ${
                modal.tipo === "error"
                  ? "bg-rose-100 text-rose-600"
                  : "bg-emerald-100 text-emerald-600"
              }`}
            >
              {modal.tipo === "error" ? "⚠️" : "🎉"}
            </div>

            <h3
              className={`text-xl font-black mb-2 ${
                modal.tipo === "error" ? "text-rose-600" : "text-emerald-600"
              }`}
            >
              {modal.tipo === "error" ? "Atención" : "¡Éxito!"}
            </h3>

            <p className="text-gray-600 font-medium mb-6 text-sm leading-relaxed">
              {modal.texto}
            </p>

            <button
              type="button"
              onClick={cerrarModal}
              className={`w-full py-3.5 rounded-2xl font-black text-white shadow-lg transition cursor-pointer ${
                modal.tipo === "error"
                  ? "bg-rose-600 hover:bg-rose-700 shadow-rose-200"
                  : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200"
              }`}
            >
              Aceptar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}