import { DIMENSOES } from "./dimensoes";

// `chave` é "notaCalcada": o enum do backend é "CALCADA" e o campo das médias é "calcada".
export const DIMENSOES_DASHBOARD = DIMENSOES.map(({ chave, rotulo }) => ({
  enumerado: chave.slice(4).toUpperCase(),
  campo: chave.slice(4).toLowerCase(),
  rotulo,
}));

export function rotuloDaDimensao(enumerado) {
  return DIMENSOES_DASHBOARD.find((d) => d.enumerado === enumerado)?.rotulo ?? enumerado;
}