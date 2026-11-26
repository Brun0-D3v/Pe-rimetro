import { useCallback } from "react";
import { buscarHistoricoDoTrecho } from "../services/dashboardService";
import { useDadosRemotos } from "./useDadosRemotos";

// Sem trecho escolhido não há o que buscar: devolve `dados: null` sem chamar a API.
export function useHistoricoTrecho(trechoId) {
  const buscar = useCallback(
    () => (trechoId ? buscarHistoricoDoTrecho(trechoId) : Promise.resolve(null)),
    [trechoId]
  );
  return useDadosRemotos(buscar);
}