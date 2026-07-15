"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirige automáticamente a la pantalla de login al cargar
    router.replace("/login");
  }, [router]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
      <p className="text-gray-500 animate-pulse font-medium">Redireccionando...</p>
    </div>
  );
}