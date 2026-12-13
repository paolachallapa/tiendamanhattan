"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type TemaApp = "light" | "dark";

interface ThemeContextValue {
  tema: TemaApp;
  esOscuro: boolean;
  setTema: (tema: TemaApp) => void;
  alternarTema: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  tema: "light",
  esOscuro: false,
  setTema: () => {},
  alternarTema: () => {},
});

const STORAGE_KEY = "manhattan_app_tema";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [tema, setTemaState] = useState<TemaApp>("light");

  const aplicarEnHtml = (nuevoTema: TemaApp) => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", nuevoTema === "dark");
    }
  };

  useEffect(() => {
    const guardado = localStorage.getItem(STORAGE_KEY);
    if (guardado === "dark" || guardado === "light") {
      setTemaState(guardado);
      aplicarEnHtml(guardado);
    } else {
      aplicarEnHtml("light");
    }
  }, []);

  const setTema = (nuevoTema: TemaApp) => {
    setTemaState(nuevoTema);
    localStorage.setItem(STORAGE_KEY, nuevoTema);
    aplicarEnHtml(nuevoTema);
  };

  const alternarTema = () => {
    setTema(tema === "light" ? "dark" : "light");
  };

  return (
    <ThemeContext.Provider
      value={{ tema, esOscuro: tema === "dark", setTema, alternarTema }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTema() {
  return useContext(ThemeContext);
}