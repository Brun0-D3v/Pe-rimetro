import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PilhaDeToasts from "../components/ui/PilhaDeToasts";
import { ToastContexto } from "./toastContexto";

export const MAXIMO_TOASTS = 3;
export const DURACAO_TOAST_MS = 4000;

// Avisos de resultado de ação (sucesso/erro/info). Erros ficam até a pessoa fechar.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const proximoId = useRef(1);
  const temporizadores = useRef(new Map());

  const fechar = useCallback((id) => {
    clearTimeout(temporizadores.current.get(id));
    temporizadores.current.delete(id);
    setToasts((atuais) => atuais.filter((toast) => toast.id !== id));
  }, []);

  const agendar = useCallback(
    (id) => {
      clearTimeout(temporizadores.current.get(id));
      temporizadores.current.set(id, setTimeout(() => fechar(id), DURACAO_TOAST_MS));
    },
    [fechar]
  );

  const pausar = useCallback((id) => {
    clearTimeout(temporizadores.current.get(id));
    temporizadores.current.delete(id);
  }, []);

  const adicionar = useCallback(
    (tipo, texto) => {
      const id = proximoId.current++;
      setToasts((atuais) => {
        const proximos = [...atuais, { id, tipo, texto }];
        const excedentes = proximos.slice(0, Math.max(0, proximos.length - MAXIMO_TOASTS));
        excedentes.forEach((toast) => {
          clearTimeout(temporizadores.current.get(toast.id));
          temporizadores.current.delete(toast.id);
        });
        return proximos.slice(-MAXIMO_TOASTS);
      });
      if (tipo !== "erro") agendar(id);
      return id;
    },
    [agendar]
  );

  useEffect(() => {
    const mapa = temporizadores.current;
    return () => mapa.forEach((temporizador) => clearTimeout(temporizador));
  }, []);

  const api = useMemo(
    () => ({
      sucesso: (texto) => adicionar("sucesso", texto),
      erro: (texto) => adicionar("erro", texto),
      info: (texto) => adicionar("info", texto),
      fechar,
    }),
    [adicionar, fechar]
  );

  const retomar = useCallback(
    (id) => {
      const toast = toasts.find((item) => item.id === id);
      if (toast && toast.tipo !== "erro") agendar(id);
    },
    [toasts, agendar]
  );

  return (
    <ToastContexto.Provider value={api}>
      {children}
      <PilhaDeToasts toasts={toasts} aoFechar={fechar} aoPausar={pausar} aoRetomar={retomar} />
    </ToastContexto.Provider>
  );
}
