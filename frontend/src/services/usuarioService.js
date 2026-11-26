import api from "./api";

export async function buscarMinhasAvaliacoes({ pagina = 0, tamanho = 20 } = {}) {
  const resposta = await api.get("/usuarios/me/avaliacoes", { params: { pagina, tamanho } });
  return resposta.data;
}

export async function buscarMinhasOcorrencias({ status, pagina = 0, tamanho = 20 } = {}) {
  const resposta = await api.get("/usuarios/me/ocorrencias", { params: { status, pagina, tamanho } });
  return resposta.data;
}

export async function buscarResumo() {
  const resposta = await api.get("/usuarios/me/resumo");
  return resposta.data;
}

export async function alterarSenha({ senhaAtual, novaSenha }) {
  await api.put("/usuarios/me/senha", { senhaAtual, novaSenha });
}

export async function enviarFotoPerfil(arquivo) {
  const form = new FormData();
  form.append("arquivo", arquivo);
  return (await api.post("/usuarios/me/foto", form)).data;
}

export async function removerFotoPerfil() {
  await api.delete("/usuarios/me/foto");
}

export async function excluirConta(senha) {
  await api.delete("/usuarios/me", { data: { senha } });
}
