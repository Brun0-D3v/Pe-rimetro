import api from "./api";

export async function buscarTrechos(regiaoId) {
  const resposta = await api.get("/trechos", {
    params: regiaoId ? { regiaoId } : undefined,
  });
  return resposta.data;
}

export async function criarTrecho(dados) {
  const resposta = await api.post("/trechos", dados);
  return resposta.data;
}

export async function listarTrechosParaModeracao({ status, pagina = 0, tamanho = 20 } = {}) {
  const resposta = await api.get("/trechos/moderacao", { params: { status, pagina, tamanho } });
  return resposta.data;
}

// `alteracoes`: { nome } e/ou { status: "ATIVO" | "INATIVO" }.
export async function moderarTrecho(id, alteracoes) {
  const resposta = await api.patch(`/trechos/${id}`, alteracoes);
  return resposta.data;
}
