"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  ArrowLeft,
  Home,
  Wallet,
  Package,
  ShoppingCart,
  TrendingUp,
  CreditCard,
  ArrowRightLeft,
  FileSpreadsheet,
  Users,
  BarChart3,
  ClipboardList,
  PlusCircle,
  Search,
  KeyRound,
  ChevronRight,
  Download,
  CheckCircle2,
} from "lucide-react";

interface OpcionVista {
  titulo: string;
  descripcion: string;
  href: string;
  icon: any;
  categoria: "Operación" | "Créditos" | "Administración";
  soloAdmin?: boolean;
  requiereCaja?: boolean;
  badgeClass: string;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function MasOpcionesPage() {
  const router = useRouter();
  const [rol, setRol] = useState<string>("usuario");
  const [cajaAbierta, setCajaAbierta] = useState<boolean>(false);
  const [busqueda, setBusqueda] = useState<string>("");
  const [modalClave, setModalClave] = useState<boolean>(false);
  const [nuevaPassword, setNuevaPassword] = useState<string>("");
  const [guardandoClave, setGuardandoClave] = useState<boolean>(false);

  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [yaInstalada, setYaInstalada] = useState<boolean>(false);
  const [instalandoApp, setInstalandoApp] = useState<boolean>(false);
  const [mensajeInstalacion, setMensajeInstalacion] = useState<string>("");

  useEffect(() => {
    let activo = true;

    async function cargarEstado() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !activo) return;

      const [{ data: perfil }, { data: caja }] = await Promise.all([
        supabase.from("usuarios").select("rol").eq("id", user.id).maybeSingle(),
        supabase
          .from("caja")
          .select("id")
          .eq("responsable_id", user.id)
          .eq("estado", "abierta")
          .order("fecha_apertura", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (!activo) return;
      if (perfil?.rol) setRol(String(perfil.rol).toLowerCase());
      setCajaAbierta(!!caja);
    }

    cargarEstado();
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.error("Error registrando service worker:", err);
      });
    }

    const esStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (esStandalone) {
      setYaInstalada(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setMensajeInstalacion("");
    };

    const handleAppInstalled = () => {
      setYaInstalada(true);
      setDeferredPrompt(null);
      setMensajeInstalacion(
        "Tienda Manhattan quedó instalada como aplicación en tu equipo."
      );
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstalarApp = async () => {
    if (yaInstalada) {
      setMensajeInstalacion(
        "La aplicación ya está instalada y ejecutándose en modo app."
      );
      return;
    }

    if (!deferredPrompt) {
      setMensajeInstalacion(
        "Si el instalador automático no aparece, abre el menú del navegador (⋮) → Enviar, guardar y compartir → Instalar página como aplicación."
      );
      return;
    }

    setInstalandoApp(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setYaInstalada(true);
        setMensajeInstalacion("Aplicación instalada correctamente.");
      } else {
        setMensajeInstalacion("Instalación cancelada.");
      }
      setDeferredPrompt(null);
    } finally {
      setInstalandoApp(false);
    }
  };

  const opciones: OpcionVista[] = useMemo(
    () => [
      {
        titulo: "Inicio",
        descripcion: "Panel principal y resumen general de Tienda Manhattan.",
        href: "/dashboard",
        icon: Home,
        categoria: "Operación",
        badgeClass: "bg-blue-50 text-blue-700 border-blue-200/80",
      },
      {
        titulo: "Caja",
        descripcion: "Apertura, cierre, movimientos y control de caja actual.",
        href: "/caja",
        icon: Wallet,
        categoria: "Operación",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
      },
      {
        titulo: "Inventario",
        descripcion: "Catálogo de productos, precios y control de stock.",
        href: "/inventario",
        icon: Package,
        categoria: "Operación",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      },
      {
        titulo: "Ventas",
        descripcion: "Punto de venta y registro de ventas del turno.",
        href: cajaAbierta ? "/ventas" : "/caja",
        icon: ShoppingCart,
        categoria: "Operación",
        requiereCaja: !cajaAbierta,
        badgeClass: "bg-violet-50 text-violet-700 border-violet-200/80",
      },
      {
        titulo: "Compras",
        descripcion: "Ingreso de mercadería y reposición de inventario.",
        href: cajaAbierta ? "/compras" : "/caja",
        icon: TrendingUp,
        categoria: "Operación",
        requiereCaja: !cajaAbierta,
        badgeClass: "bg-orange-50 text-orange-700 border-orange-200/80",
      },
      {
        titulo: "Historial de caja",
        descripcion: "Cierres anteriores, arqueos y movimientos registrados.",
        href: "/caja/historial",
        icon: ArrowRightLeft,
        categoria: "Operación",
        badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200/80",
      },
      {
        titulo: "Gestión de créditos",
        descripcion: "Cuentas por cobrar agrupadas por cliente con cobro rápido.",
        href: cajaAbierta ? "/creditos" : "/caja",
        icon: CreditCard,
        categoria: "Créditos",
        requiereCaja: !cajaAbierta,
        badgeClass: "bg-pink-50 text-pink-700 border-pink-200/80",
      },
      
      {
        titulo: "Nuevo fío",
        descripcion: "Registrar un nuevo crédito o añadir productos a un cliente.",
        href: "/creditos/nuevo",
        icon: PlusCircle,
        categoria: "Créditos",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      },
      {
        titulo: "Planilla",
        descripcion: "Control de planilla, pagos y registros administrativos.",
        href: "/caja/planilla",
        icon: FileSpreadsheet,
        categoria: "Administración",
        soloAdmin: true,
        badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
      },
      {
        titulo: "Personal",
        descripcion: "Gestión de usuarios, roles y accesos del equipo.",
        href: "/dashboard/usuarios/nuevo",
        icon: Users,
        categoria: "Administración",
        soloAdmin: true,
        badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
      },
        {
        titulo: "historial ventas",
        descripcion: "Gestión de usuarios, roles y accesos del equipo.",
        href: "/ventas/historial",
        icon: ArrowRightLeft,
        categoria: "Administración",
        soloAdmin: true,
        badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
      },
      {
        titulo: "Directorio de créditos",
        descripcion: "Historial completo, productos pagados, pendientes y stock.",
        href: "/creditos/directorio",
        icon: ClipboardList,
        categoria: "Administración",
        soloAdmin: true,
        badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
      },
      {
        titulo: "Reportes",
        descripcion: "Informes, balances y métricas de rendimiento.",
        href: "/reportes",
        icon: BarChart3,
        categoria: "Administración",
        soloAdmin: true,
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      },
    ],
    [cajaAbierta]
  );

  const opcionesFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return opciones.filter((op) => {
      if (op.soloAdmin && rol !== "admin") return false;
      if (!q) return true;
      return (
        op.titulo.toLowerCase().includes(q) ||
        op.descripcion.toLowerCase().includes(q) ||
        op.categoria.toLowerCase().includes(q)
      );
    });
  }, [opciones, rol, busqueda]);

  const categorias: Array<"Operación" | "Créditos" | "Administración"> = [
    "Operación",
    "Créditos",
    "Administración",
  ];

  const handleGuardarClave = async () => {
    if (nuevaPassword.length < 6) {
      alert("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    setGuardandoClave(true);
    const { error } = await supabase.auth.updateUser({ password: nuevaPassword });
    if (error) {
      alert("Error: " + error.message);
    } else {
      alert("Contraseña actualizada correctamente.");
      setNuevaPassword("");
      setModalClave(false);
    }
    setGuardandoClave(false);
  };

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-700 block">
                CONSULTAS Y CONTROL
              </span>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900">
                Más Opciones
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Accede a todas las vistas, herramientas de créditos y control de
                Tienda Manhattan.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalClave(true)}
            className="self-start md:self-auto bg-slate-100 hover:bg-slate-200 text-slate-800 px-4 py-2.5 rounded-2xl text-xs font-black inline-flex items-center gap-2 transition cursor-pointer"
          >
            <KeyRound size={15} className="text-amber-600" />
            Cambiar clave
          </button>
        </header>

        <section className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-sm">
          <div className="relative">
            <Search
              size={18}
              className="text-slate-400 absolute left-4 top-1/2 -translate-y-1/2"
            />
            <input
              type="text"
              placeholder="Buscar vista o función (caja, créditos, inventario, reportes...)"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition"
            />
          </div>
        </section>

        {categorias.map((cat) => {
          const itemsCat = opcionesFiltradas.filter((o) => o.categoria === cat);
          if (itemsCat.length === 0) return null;

          return (
            <section key={cat} className="space-y-3">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-500 px-1">
                {cat}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {itemsCat.map((op) => {
                  const Icono = op.icon;
                  return (
                    <Link
                      key={op.titulo}
                      href={op.href}
                      className="bg-white hover:bg-indigo-50/30 p-5 rounded-3xl border border-slate-200/80 hover:border-indigo-300 shadow-sm flex items-center justify-between gap-4 transition group"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${op.badgeClass}`}
                        >
                          <Icono size={20} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-black text-base text-slate-900 group-hover:text-indigo-700 transition">
                              {op.titulo}
                            </h3>
                            {op.requiereCaja && (
                              <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                                Requiere caja abierta
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {op.descripcion}
                          </p>
                        </div>
                      </div>

                      <ChevronRight
                        size={18}
                        className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition shrink-0"
                      />
                    </Link>
                  );
                })}

                {cat === "Operación" && (
                  <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-11 h-11 rounded-2xl border bg-indigo-50 text-indigo-700 border-indigo-200/80 flex items-center justify-center shrink-0">
                          {yaInstalada ? (
                            <CheckCircle2 size={20} />
                          ) : (
                            <Download size={20} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-black text-base text-slate-900">
                              {yaInstalada
                                ? "Aplicación instalada"
                                : "Instalar página como aplicación"}
                            </h3>
                            <span
                              className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                yaInstalada
                                  ? "bg-emerald-100 text-emerald-800"
                                  : deferredPrompt
                                  ? "bg-indigo-100 text-indigo-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {yaInstalada
                                ? "Activa"
                                : deferredPrompt
                                ? "Lista para instalar"
                                : "PWA"}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Abre Tienda Manhattan en su propia ventana sin barra
                            de pestañas.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleInstalarApp}
                        disabled={instalandoApp}
                        className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-3.5 py-2 rounded-2xl text-xs font-black transition cursor-pointer shrink-0"
                      >
                        {instalandoApp
                          ? "Abriendo..."
                          : yaInstalada
                          ? "Instalada"
                          : "Instalar"}
                      </button>
                    </div>

                    {mensajeInstalacion && (
                      <p className="text-[11px] font-semibold text-indigo-700 bg-indigo-50/80 border border-indigo-100 rounded-2xl px-3.5 py-2">
                        {mensajeInstalacion}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>
          );
        })}

        {modalClave && (
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-sm shadow-2xl space-y-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Cambiar clave
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ingresa tu nueva contraseña (mínimo 6 caracteres).
                </p>
              </div>

              <input
                type="password"
                placeholder="Nueva contraseña..."
                value={nuevaPassword}
                onChange={(e) => setNuevaPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
              />

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleGuardarClave}
                  disabled={guardandoClave}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black py-3 rounded-2xl transition disabled:opacity-50 cursor-pointer"
                >
                  {guardandoClave ? "Guardando..." : "Guardar"}
                </button>
                <button
                  type="button"
                  onClick={() => setModalClave(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black py-3 rounded-2xl transition cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}