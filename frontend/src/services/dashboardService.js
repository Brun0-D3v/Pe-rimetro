import api from "./api";

// Parâmetros vazios ("") viram `undefined` e não vão na URL.
const ou = (valor) => (valor === "" || valor === null ? undefined : valor);

export async function buscarIndicadores({ regiaoId } = {}) {
  return (await api.get("/dashboard/indicadores", { params: { regiaoId: ou(regiaoId) } })).data;
}

export async function buscarTrechosCriticos({ regiaoId, dimensao, limite = 10 } = {}) {
  return (
    await api.get("/dashboard/trechos-criticos", {
      params: { regiaoId: ou(regiaoId), dimensao: ou(dimensao), limite },
    })
  ).data;
}

export async function buscarOcorrenciasDoDashboard({ regiaoId, categoriaId, pagina = 0, tamanho = 10 } = {}) {
  return (
    await api.get("/dashboard/ocorrencias", {
      params: { regiaoId: ou(regiaoId), categoriaId: ou(categoriaId), pagina, tamanho },
    })
  ).data;
}

export async function buscarHistoricoDoTrecho(trechoId) {
  return (await api.get(`/dashboard/trechos/${trechoId}/historico`)).data;
}