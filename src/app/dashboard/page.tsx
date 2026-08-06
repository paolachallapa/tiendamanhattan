"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Wallet,
  Package,
  ShoppingCart,
  CreditCard,
  ArrowRightLeft,
  TrendingUp,
} from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [cargandoPass, setCargandoPass] = useState(false);
  const [cajaAbierta, setCajaAbierta] = useState(false);

  useEffect(() => {
    async function loadData() {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      if (!authUser) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("usuarios")
        .select("nombre, rol")
        .eq("id", authUser.id)
        .single();

      setUser({ email: authUser.email, ...profile });

      const { data: caja } = await supabase
        .from("caja")
        .select("id")
        .eq("responsable_id", authUser.id)
        .eq("estado", "abierta")
        .order("fecha_apertura", { ascending: false })
        .limit(1)
        .maybeSingle();

      setCajaAbierta(!!caja);
      setLoading(false);
    }
    loadData();
  }, [router]);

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
    const { error } = await supabase.auth.updateUser({
      password: nuevaPassword,
    });
    if (error) {
      alert("Error: " + error.message);
    } else {
      alert("Contraseña actualizada correctamente.");
      setNuevaPassword("");
      setIsModalOpen(false);
    }
    setCargandoPass(false);
  };

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-indigo-50 font-bold text-indigo-600">
        Cargando...
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 p-6">
      <nav className="bg-white/80 backdrop-blur-md border border-white p-4 rounded-2xl shadow-sm flex items-center justify-between mb-8">
        <h1 className="text-xl font-black text-indigo-900 tracking-tighter">
          Tienda Manhattan
        </h1>
        <div className="flex items-center gap-3">
          <div className="bg-indigo-100 text-indigo-700 px-4 py-1.5 rounded-full text-sm font-bold border border-indigo-200">
            {user?.nombre} | {user?.rol?.toUpperCase()}
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="p-2.5 bg-amber-400 rounded-full hover:bg-amber-500 transition shadow-md"
          >
            🔑
          </button>
          <button
            onClick={handleLogout}
            className="px-5 py-2 bg-rose-500 text-white font-bold rounded-xl hover:bg-rose-600 transition shadow-lg shadow-rose-200"
          >
            Salir
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto">
        <header className="mb-10 text-center">
          <h2 className="text-4xl font-extrabold text-gray-900">
            ¡Hola, {user?.nombre}! 👋
          </h2>
          <p className="text-indigo-600 font-medium mt-2">
            ¿Qué vamos a vender hoy?
          </p>
          {!cajaAbierta && (
            <p className="mt-4 text-sm bg-amber-100 text-amber-800 p-2 rounded-lg inline-block font-bold">
              ⚠️ No tienes una caja abierta. Ve a "Control de Caja" para
              iniciar.
            </p>
          )}
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Control de Caja */}
          <Link
            href="/caja"
            className="group p-6 bg-white rounded-3xl border border-white shadow-xl shadow-indigo-100 hover:scale-105 transition duration-300"
          >
            <div className="bg-blue-500 w-12 h-12 rounded-2xl mb-4 flex items-center justify-center text-white shadow-lg">
              <Wallet size={24} />
            </div>
            <h3 className="font-black text-gray-900 text-lg">
              Control de Caja
            </h3>
            <p className="text-gray-500 text-sm">Arqueos y cierres.</p>
          </Link>

          {/* Inventario */}
          <Link
            href="/inventario"
            className="group p-6 bg-white rounded-3xl border border-white shadow-xl shadow-indigo-100 hover:scale-105 transition duration-300"
          >
            <div className="bg-emerald-500 w-12 h-12 rounded-2xl mb-4 flex items-center justify-center text-white shadow-lg">
              <Package size={24} />
            </div>
            <h3 className="font-black text-gray-900 text-lg">Inventario</h3>
            <p className="text-gray-500 text-sm">Gestión de productos.</p>
          </Link>

         {/* Nueva Venta */}
          <Link
            href="/ventas"
            title={!cajaAbierta ? "Debes abrir caja primero" : ""}
            className={`group p-6 bg-white rounded-3xl border border-white shadow-xl ${!cajaAbierta ? "opacity-50 cursor-not-allowed pointer-events-none" : "hover:scale-105"} transition duration-300`}
          >
            <div className="bg-violet-500 w-12 h-12 rounded-2xl mb-4 flex items-center justify-center text-white shadow-lg">
              <ShoppingCart size={24} />
            </div>
            <h3 className="font-black text-gray-900 text-lg">Nueva Venta</h3>
            <p className="text-gray-500 text-sm">
              {cajaAbierta
                ? "Facturación rápida."
                : "Debes abrir caja primero."}
            </p>
          </Link>

          {/* Nueva Compra */}
          <Link
            href="/compras"
            title={!cajaAbierta ? "Debes abrir caja primero" : ""}
            className={`group p-6 bg-white rounded-3xl border border-white shadow-xl ${!cajaAbierta ? "opacity-50 cursor-not-allowed pointer-events-none" : "hover:scale-105"} transition duration-300`}
          >
            <div className="bg-orange-500 w-12 h-12 rounded-2xl mb-4 flex items-center justify-center text-white shadow-lg">
              <TrendingUp size={24} />
            </div>
            <h3 className="font-black text-gray-900 text-lg">Nueva Compra</h3>
            <p className="text-gray-500 text-sm">
              {cajaAbierta
                ? "Registro de proveedores."
                : "Debes abrir caja primero."}
            </p>
          </Link>

          {/* Créditos y Préstamos */}
          <Link
            href="/creditos"
            title={!cajaAbierta ? "Debes abrir caja primero" : ""}
            className={`group p-6 bg-white rounded-3xl border border-white shadow-xl ${!cajaAbierta ? "opacity-50 cursor-not-allowed pointer-events-none" : "hover:scale-105"} transition duration-300`}
          >
            <div className="bg-pink-500 w-12 h-12 rounded-2xl mb-4 flex items-center justify-center text-white shadow-lg">
              <CreditCard size={24} />
            </div>
            <h3 className="font-black text-gray-900 text-lg">Créditos</h3>
            <p className="text-gray-500 text-sm">
              {cajaAbierta
                ? "Préstamos y cuentas por cobrar."
                : "Debes abrir caja primero."}
            </p>
          </Link>

          {/* Historial de Caja */}
          <Link
            href="/caja/historial"
            className="group p-6 bg-white rounded-3xl border border-white shadow-xl hover:scale-105 transition duration-300"
          >
            <div className="bg-cyan-600 w-12 h-12 rounded-2xl mb-4 flex items-center justify-center text-white shadow-lg">
              <ArrowRightLeft size={24} />
            </div>
            <h3 className="font-black text-gray-900 text-lg">Historial de Caja</h3>
            <p className="text-gray-500 text-sm">
              Aperturas y cierres pasados.
            </p>
          </Link>
        </div>

        {/* Panel Administrativo Expandido */}
        {user?.rol === "admin" && (
          <div className="mt-10 bg-indigo-600 p-8 rounded-3xl shadow-xl">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
              <div>
                <h2 className="text-white text-2xl font-black">
                  Panel Administrativo
                </h2>
                <p className="text-indigo-100 opacity-80">
                  Acceso total a gestión, compras y reportes.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
              <Link
                href="/dashboard/usuarios/nuevo"
                className="bg-white/10 hover:bg-white/20 transition text-white p-4 rounded-2xl font-bold text-center border border-white/10"
              >
                Gestionar Personal
              </Link>
              <Link
                href="/compras"
                className="bg-white text-indigo-600 hover:bg-indigo-50 transition p-4 rounded-2xl font-bold text-center shadow-sm"
              >
                Registrar Compras
              </Link>
              <Link
                href="/ventas"
                className="bg-white text-indigo-600 hover:bg-indigo-50 transition p-4 rounded-2xl font-bold text-center shadow-sm"
              >
                 ventas
              </Link>
              <Link
                href="/creditos"
                className="bg-white text-indigo-600 hover:bg-indigo-50 transition p-4 rounded-2xl font-bold text-center shadow-sm"
              >
                creditos
              </Link>
              <Link
                href="/reportes"
                className="bg-white text-indigo-600 hover:bg-indigo-50 transition p-4 rounded-2xl font-bold text-center shadow-sm"
              >
                Reportes de Ventas
              </Link>
            </div>
          </div>
        )}
      </main>

      {isModalOpen && (
        <div className="fixed inset-0 bg-indigo-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-2xl border-4 border-indigo-100">
            <h3 className="text-xl font-black text-gray-900 mb-2">
              Cambiar clave
            </h3>
            <p className="text-gray-500 text-sm mb-6">
              Elige una nueva contraseña segura.
            </p>
            <input
              type="password"
              className="w-full bg-gray-100 rounded-2xl p-4 mb-4 font-bold text-gray-800 outline-none focus:ring-4 focus:ring-indigo-200"
              placeholder="Nueva contraseña..."
              value={nuevaPassword}
              onChange={(e) => setNuevaPassword(e.target.value)}
            />
            <div className="flex gap-3">
              <button
                onClick={handleCambiarPassword}
                className="flex-1 bg-indigo-600 text-white font-black py-4 rounded-2xl hover:bg-indigo-700 transition shadow-lg shadow-indigo-200"
              >
                Guardar
              </button>
              <button
                onClick={() => setIsModalOpen(false)}
                className="flex-1 bg-gray-100 text-gray-500 font-black py-4 rounded-2xl hover:bg-gray-200 transition"
              >
                Salir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}