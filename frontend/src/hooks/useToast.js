import { useContext } from "react";
import { ToastContexto } from "../context/toastContexto";

export function useToast() {
  const contexto = useContext(ToastContexto);
  if (!contexto) {
    throw new Error("useToast precisa ser usado dentro de um ToastProvider");
  }
  return contexto;
}
