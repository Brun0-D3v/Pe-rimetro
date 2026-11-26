import { useCallback } from "react";
import { buscarTrechosCriticos } from "../services/dashboardService";
import { useDadosRemotos } from "./useDadosRemotos";

export function useTrechosCriticos({ regiaoId, dimensao }) {
  const buscar = useCallback(() => buscarTrechosCriticos({ regiaoId, dimensao }), [regiaoId, dimensao]);
  return useDadosRemotos(buscar);
}