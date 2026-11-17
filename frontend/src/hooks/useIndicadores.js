import { useCallback } from "react";
import { buscarIndicadores } from "../services/dashboardService";
import { useDadosRemotos } from "./useDadosRemotos";

export function useIndicadores(regiaoId) {
  const buscar = useCallback(() => buscarIndicadores({ regiaoId }), [regiaoId]);
  return useDadosRemotos(buscar);
}