"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { useTema } from "./ThemeProvider";
import {
  Home,
  Wallet,
  Package,
  ShoppingCart,
  CreditCard,
  ArrowRightLeft,
  TrendingUp,
  KeyRound,
  FileSpreadsheet,
  Menu,
  X,
  Sun,
  Moon,
} from "lucide-react";

export default function NavbarManhattan() {
  const pathname = usePathname();
  const router = useRouter();
  const { esOscuro, alternarTema } = useTema();

  const [user, setUser] = useState<{
    nombre?: string;
    rol?: string;
    email?: string;
  } | null>(null);
  const [cajaAbierta, setCajaAbierta] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [cargandoPass, setCargandoPass] = useState(false);

  useEffect(() => {
    let activo = true;

    async function cargarSesionYEstado(sessionUserId?: string, sessionEmail?: string) {
      let uid = sessionUserId;
      let email = sessionEmail;

      if (!uid) {
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();
        uid = authUser?.id;
        email = authUser?.email;
      }

      if (!uid || !activo) {
        if (activo) {
          setUser(null);
          setCajaAbierta(false);
        }
        return;
      }

      const [{ data: profile }, { data: caja }] = await Promise.all([
        supabase
          .from("usuarios")
          .select("nombre, rol")
          .eq("id", uid)
          .maybeSingle(),
        supabase
          .from("caja")
          .select("id")
          .eq("responsable_id", uid)
          .eq("estado", "abierta")
          .order("fecha_apertura", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (!activo) return;
      setUser({ email, ...(profile || {}) });
      setCajaAbierta(!!caja);
    }

    cargarSesionYEstado();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setUser(null);
        setCajaAbierta(false);
      } else {
        cargarSesionYEstado(session.user.id, session.user.email);
      }
    });

    return () => {
      activo = false;
      subscription.unsubscribe();
    };
  }, [pathname]);

  const handleLogout = async () => {
    setUser(null);
    setCajaAbierta(false);
    setMenuAbierto(false);
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  const handleCambiarPassword = async () => {
    if (nuevaPassword.length < 6) {
      alert("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    setCargandoPass(true);
    const { error } = await supabase.auth.updateUser({ password: nuevaPassword });
    if (error) {
      alert("Error: " + error.message);
    } else {
      alert("Contraseña actualizada correctamente.");
      setNuevaPassword("");
      setIsModalOpen(false);
    }
    setCargandoPass(false);
  };

  const enlacesNav = useMemo(() => {
    const base = [
      {
        href: "/dashboard",
        label: "INICIO",
        icon: Home,
        bloqueado: false,
        pillClass:
          "bg-[#162246] text-blue-300 border-blue-500/50 hover:bg-[#1c2b59]",
        activeClass:
          "bg-[#1d2e61] text-white border-blue-400 ring-1 ring-blue-400/40",
      },
      {
        href: "/caja",
        label: "CAJA",
        icon: Wallet,
        bloqueado: false,
        pillClass:
          "bg-[#241d11] text-amber-300 border-amber-500/45 hover:bg-[#2e2515]",
        activeClass:
          "bg-[#332815] text-amber-200 border-amber-400 ring-1 ring-amber-400/40",
      },
      {
        href: "/inventario",
        label: "INVENTARIO",
        icon: Package,
        bloqueado: false,
        pillClass:
          "bg-[#102621] text-emerald-300 border-emerald-500/45 hover:bg-[#15312b]",
        activeClass:
          "bg-[#16362f] text-emerald-200 border-emerald-400 ring-1 ring-emerald-400/40",
      },
      {
        href: cajaAbierta ? "/ventas" : "/caja",
        label: "VENTAS",
        icon: ShoppingCart,
        bloqueado: !cajaAbierta,
        matchPath: "/ventas",
        pillClass:
          "bg-[#201636] text-violet-300 border-violet-500/45 hover:bg-[#2a1d47]",
        activeClass:
          "bg-[#2e204f] text-violet-200 border-violet-400 ring-1 ring-violet-400/40",
      },
      {
        href: cajaAbierta ? "/compras" : "/caja",
        label: "COMPRAS",
        icon: TrendingUp,
        bloqueado: !cajaAbierta,
        matchPath: "/compras",
        pillClass:
          "bg-[#291910] text-orange-300 border-orange-500/45 hover:bg-[#362115]",
        activeClass:
          "bg-[#3b2416] text-orange-200 border-orange-400 ring-1 ring-orange-400/40",
      },
      {
        href: cajaAbierta ? "/creditos" : "/caja",
        label: "CRÉDITOS",
        icon: CreditCard,
        bloqueado: !cajaAbierta,
        matchPath: "/creditos",
        pillClass:
          "bg-[#291322] text-pink-300 border-pink-500/45 hover:bg-[#36182d]",
        activeClass:
          "bg-[#3d1b33] text-pink-200 border-pink-400 ring-1 ring-pink-400/40",
      },
      {
        href: "/caja/historial",
        label: "HISTORIAL CAJA",
        icon: ArrowRightLeft,
        bloqueado: false,
        pillClass:
          "bg-[#0f242b] text-cyan-300 border-cyan-500/45 hover:bg-[#14303a]",
        activeClass:
          "bg-[#163642] text-cyan-200 border-cyan-400 ring-1 ring-cyan-400/40",
      },
      {
        href: "/mas-opciones",
        label: "MÁS OPCIONES",
        icon: Menu,
        bloqueado: false,
        pillClass:
          "bg-[#241c12] text-amber-300 border-amber-500/45 hover:bg-[#302518]",
        activeClass:
          "bg-[#362919] text-amber-200 border-amber-400 ring-1 ring-amber-400/40",
      },
    ];

    if (user?.rol === "admin") {
      base.push({
        href: "/caja/planilla",
        label: "PLANILLA",
        icon: FileSpreadsheet,
        bloqueado: false,
        pillClass:
          "bg-[#261a0e] text-amber-300 border-amber-600/50 hover:bg-[#332212]",
        activeClass:
          "bg-[#382513] text-amber-200 border-amber-400 ring-1 ring-amber-400/40",
      });
    }

    return base;
  }, [cajaAbierta, user?.rol]);

  if (pathname === "/login") return null;

  const nombreMostrado =
    user?.nombre || user?.email?.split("@")[0] || "Usuario";
  const rolMostrado = user?.rol || "Usuario";

  return (
    <>
      <nav className="w-full bg-[#060b19] border-b border-slate-800/70 text-slate-100">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => setMenuAbierto((prev) => !prev)}
              aria-label="Abrir o cerrar menú"
              className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800 transition cursor-pointer"
            >
              {menuAbierto ? <X size={18} /> : <Menu size={18} />}
            </button>

            <div className="w-11 h-11 rounded-2xl bg-[#1d64ff] flex items-center justify-center font-black text-xl text-white shadow-lg shadow-blue-600/25 shrink-0">
              M
            </div>

            <div>
              <span className="text-lg md:text-xl font-black tracking-wider uppercase text-white block leading-tight">
                TIENDA MANHATTAN
              </span>
              <span className="text-xs md:text-sm text-slate-400 font-medium block leading-tight">
                Hola, {nombreMostrado}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 md:gap-3.5">
            <div className="text-right leading-tight hidden sm:block">
              <span className="text-[10px] font-black tracking-widest uppercase text-slate-400 block">
                SINCRONIZADO
              </span>
              <span className="text-xs font-extrabold text-white capitalize">
                {rolMostrado}
              </span>
            </div>

            <button
              type="button"
              onClick={alternarTema}
              aria-label="Cambiar modo claro y oscuro"
              title={esOscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              className="px-3 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 transition cursor-pointer"
            >
              {esOscuro ? <Sun size={14} /> : <Moon size={14} />}
              <span className="hidden md:inline">
                {esOscuro ? "Claro" : "Oscuro"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              title="Cambiar clave"
              className="w-9 h-9 rounded-full bg-[#131b2e] border border-slate-800 hover:border-slate-700 flex items-center justify-center text-amber-400 transition cursor-pointer"
            >
              <KeyRound size={15} />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="text-xs font-bold underline underline-offset-2 text-slate-200 hover:text-white transition cursor-pointer"
            >
              Salir
            </button>
          </div>
        </div>

        {/* PÍLDORAS DE NAVEGACIÓN EN ESCRITORIO */}
        <div className="hidden lg:flex max-w-7xl mx-auto px-4 md:px-8 pb-4 flex-wrap items-center gap-2.5">
          {enlacesNav.map((item) => {
            const Icono = item.icon;
            const rutaObjetivo = item.matchPath || item.href;
            const activa = pathname === rutaObjetivo;

            return (
              <Link
                key={item.label}
                href={item.href}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black tracking-wide border transition ${
                  activa ? item.activeClass : item.pillClass
                } ${item.bloqueado ? "opacity-55" : ""}`}
              >
                <Icono size={14} className="shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* MENÚ DESPLEGABLE EN MÓVIL / TABLET */}
        {menuAbierto && (
          <div className="lg:hidden max-w-7xl mx-auto px-4 md:px-8 pb-4 pt-2 border-t border-slate-800/70 space-y-2.5">
            <div className="sm:hidden flex items-center justify-between text-xs bg-[#0d1426] border border-slate-800 px-3.5 py-2 rounded-xl">
              <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                SINCRONIZADO
              </span>
              <span className="font-extrabold text-white capitalize">
                {rolMostrado}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {enlacesNav.map((item) => {
                const Icono = item.icon;
                const rutaObjetivo = item.matchPath || item.href;
                const activa = pathname === rutaObjetivo;

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMenuAbierto(false)}
                    className={`flex items-center justify-between px-4 py-2.5 rounded-full text-xs font-black tracking-wide border transition ${
                      activa ? item.activeClass : item.pillClass
                    } ${item.bloqueado ? "opacity-55" : ""}`}
                  >
                    <span className="flex items-center gap-2">
                      <Icono size={14} className="shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.bloqueado && (
                      <span className="text-[10px] font-black uppercase text-amber-300">
                        Caja
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* MODAL CAMBIAR CONTRASEÑA */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#0b1224] border border-slate-800 rounded-3xl p-7 w-full max-w-sm shadow-2xl text-slate-100">
            <h3 className="text-lg font-black text-white mb-1">Cambiar clave</h3>
            <p className="text-slate-400 text-xs mb-5">
              Elige una nueva contraseña segura.
            </p>
            <input
              type="password"
              className="w-full bg-[#111a33] border border-slate-700 rounded-2xl p-3.5 mb-4 font-bold text-white outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Nueva contraseña..."
              value={nuevaPassword}
              onChange={(e) => setNuevaPassword(e.target.value)}
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCambiarPassword}
                disabled={cargandoPass}
                className="flex-1 bg-blue-600 text-white font-black py-3 rounded-2xl hover:bg-blue-500 transition disabled:opacity-50"
              >
                {cargandoPass ? "Guardando..." : "Guardar"}
              </button>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex-1 bg-slate-800 text-slate-300 font-black py-3 rounded-2xl hover:bg-slate-700 transition"
              >
                Salir
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}