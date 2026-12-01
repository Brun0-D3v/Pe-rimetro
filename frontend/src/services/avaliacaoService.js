import api from "./api";

export async function enviarAvaliacao(trechoId, notas) {
  const resposta = await api.post(`/trechos/${trechoId}/avaliacoes`, notas);
  return resposta.data;
}

// Devolve null quando a pessoa ainda não avaliou o trecho (404 é o caminho normal).
export async function buscarMinhaAvaliacao(trechoId) {
  try {
    const resposta = await api.get(`/usuarios/me/avaliacoes/trecho/${trechoId}`);
    return resposta.data;
  } catch (erro) {
    if (erro.response?.status === 404) return null;
    throw erro;
  }
}

// Exclui a avaliação da pessoa no trecho e devolve o trecho com o índice recalculado.
export async function excluirMinhaAvaliacao(trechoId) {
  const resposta = await api.delete(`/usuarios/me/avaliacoes/trecho/${trechoId}`);
  return resposta.data;
}
