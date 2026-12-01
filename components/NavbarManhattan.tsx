"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../src/lib/supabase";
import {
  Home,
  Wallet,
  Package,
  ShoppingCart,
  CreditCard,
  ArrowRightLeft,
  TrendingUp,
  KeyRound,
  Users,
  FileSpreadsheet,
  BarChart3,
  Menu,
  X,
} from "lucide-react";

export default function NavbarManhattan() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<{ nombre?: string; rol?: string; email?: string } | null>(null);
  const [cajaAbierta, setCajaAbierta] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [cargandoPass, setCargandoPass] = useState(false);

  useEffect(() => {
    let activo = true;

    async function cargarSesionYEstado() {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!authUser || !activo) return;

      const [{ data: profile }, { data: caja }] = await Promise.all([
        supabase.from("usuarios").select("nombre, rol").eq("id", authUser.id).single(),
        supabase
          .from("caja")
          .select("id")
          .eq("responsable_id", authUser.id)
          .eq("estado", "abierta")
          .order("fecha_apertura", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (!activo) return;
      setUser({ email: authUser.email, ...profile });
      setCajaAbierta(!!caja);
    }

    cargarSesionYEstado();
    return () => {
      activo = false;
    };
  }, [pathname]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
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
        label: "Inicio",
        icon: Home,
        bloqueado: false,
      },
      {
        href: "/caja",
        label: "Control de Caja",
        icon: Wallet,
        bloqueado: false,
      },
      {
        href: "/inventario",
        label: "Inventario",
        icon: Package,
        bloqueado: false,
      },
      {
        href: cajaAbierta ? "/ventas" : "/caja",
        label: "Ventas",
        icon: ShoppingCart,
        bloqueado: !cajaAbierta,
        matchPath: "/ventas",
      },
      {
        href: cajaAbierta ? "/compras" : "/caja",
        label: "Compras",
        icon: TrendingUp,
        bloqueado: !cajaAbierta,
        matchPath: "/compras",
      },
      {
        href: cajaAbierta ? "/creditos" : "/caja",
        label: "Créditos",
        icon: CreditCard,
        bloqueado: !cajaAbierta,
        matchPath: "/creditos",
      },
      {
        href: "/caja/historial",
        label: "Historial Caja",
        icon: ArrowRightLeft,
        bloqueado: false,
      },
    ];

    if (user?.rol === "admin") {
      base.push(
        {
          href: "/caja/planilla",
          label: "Planilla",
          icon: FileSpreadsheet,
          bloqueado: false,
        },
        {
          href: "/dashboard/usuarios/nuevo",
          label: "Personal",
          icon: Users,
          bloqueado: false,
        },
        {
          href: "/reportes",
          label: "Reportes",
          icon: BarChart3,
          bloqueado: false,
        }
      );
    }

    return base;
  }, [cajaAbierta, user?.rol]);

  // No mostrar la barra en /login
  if (pathname === "/login") return null;

  return (
    <>
      <nav className="max-w-7xl mx-auto bg-white/95 backdrop-blur-md border border-white p-4 rounded-2xl shadow-sm mb-6 text-gray-800">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuAbierto((prev) => !prev)}
              aria-label="Abrir o cerrar menú"
              className="lg:hidden p-2.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition"
            >
              {menuAbierto ? <X size={20} /> : <Menu size={20} />}
            </button>

            <Link
              href="/dashboard"
              className="text-lg md:text-xl font-black text-indigo-950 tracking-tight"
            >
              Tienda Manhattan
            </Link>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            {user?.nombre && (
              <div className="hidden sm:block bg-indigo-100/80 text-indigo-700 px-3.5 py-1.5 rounded-full text-xs md:text-sm font-bold border border-indigo-200/70">
                {user.nombre} | {user.rol?.toUpperCase() || "USUARIO"}
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              title="Cambiar clave"
              className="p-2.5 bg-amber-400 rounded-full hover:bg-amber-500 transition shadow-sm text-gray-900"
            >
              <KeyRound size={16} />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 bg-rose-500 text-white text-xs md:text-sm font-bold rounded-xl hover:bg-rose-600 transition shadow-sm"
            >
              Salir
            </button>
          </div>
        </div>

        {/* NAVEGACIÓN EN ESCRITORIO */}
        <div className="hidden lg:flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-gray-100">
          {enlacesNav.map((item) => {
            const Icono = item.icon;
            const rutaObjetivo = item.matchPath || item.href;
            const activa = pathname === rutaObjetivo;

            return (
              <Link
                key={item.label}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition ${
                  activa
                    ? "bg-indigo-600 text-white shadow-sm"
                    : item.bloqueado
                    ? "bg-gray-100 text-gray-400 hover:bg-gray-200/70"
                    : "bg-indigo-50/70 text-indigo-900 hover:bg-indigo-100"
                }`}
              >
                <Icono size={14} />
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* MENÚ DESPLEGABLE EN MÓVIL / TABLET */}
        {menuAbierto && (
          <div className="lg:hidden mt-4 pt-3 border-t border-gray-100 space-y-2">
            {user?.nombre && (
              <div className="sm:hidden text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-2 rounded-xl">
                {user.nombre} · {user.rol?.toUpperCase() || "USUARIO"}
              </div>
            )}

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
                    className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition ${
                      activa
                        ? "bg-indigo-600 text-white"
                        : item.bloqueado
                        ? "bg-gray-100 text-gray-400"
                        : "bg-gray-50 text-gray-800 hover:bg-indigo-50 hover:text-indigo-700"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icono size={16} />
                      {item.label}
                    </span>
                    {item.bloqueado && (
                      <span className="text-[10px] uppercase font-black bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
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
        <div className="fixed inset-0 bg-indigo-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-2xl border-4 border-indigo-100">
            <h3 className="text-xl font-black text-gray-900 mb-2">Cambiar clave</h3>
            <p className="text-gray-500 text-sm mb-6">Elige una nueva contraseña segura.</p>
            <input
              type="password"
              className="w-full bg-gray-100 rounded-2xl p-4 mb-4 font-bold text-gray-800 outline-none focus:ring-4 focus:ring-indigo-200"
              placeholder="Nueva contraseña..."
              value={nuevaPassword}
              onChange={(e) => setNuevaPassword(e.target.value)}
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCambiarPassword}
                disabled={cargandoPass}
                className="flex-1 bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 transition shadow-lg shadow-indigo-200 disabled:opacity-50"
              >
                {cargandoPass ? "Guardando..." : "Guardar"}
              </button>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex-1 bg-gray-100 text-gray-500 font-black py-4 rounded-2xl hover:bg-gray-200 transition"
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