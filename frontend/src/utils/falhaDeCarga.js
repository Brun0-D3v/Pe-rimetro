const CODIGOS_DE_REDE = ["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT"];

const SEM_CONEXAO = {
  titulo: "Sem conexão com o servidor",
  motivo: "Não conseguimos falar com o servidor. Sua internet pode ter caído ou o servidor pode estar fora do ar.",
  solucao: "Confira sua conexão e tente de novo. Se continuar, aguarde alguns minutos.",
  acao: "tentar",
};

const SESSAO_EXPIRADA = {
  titulo: "Sua sessão expirou",
  motivo: "Por segurança, sua sessão terminou e o servidor não reconhece mais o seu acesso.",
  solucao: "Entre novamente para ver suas ocorrências.",
  acao: "entrar",
};

const ACESSO_NEGADO = {
  titulo: "Acesso negado",
  motivo: "Sua conta não tem permissão para ver essas ocorrências.",
  solucao: "Saia e entre de novo com a conta correta. Se continuar, avise a equipe.",
  acao: "tentar",
};

const MUITAS_TENTATIVAS = {
  titulo: "Muitas tentativas seguidas",
  motivo: "Foram feitos pedidos demais em pouco tempo e o servidor pediu uma pausa.",
  solucao: "Aguarde cerca de um minuto e tente de novo.",
  acao: "tentar",
};

const ERRO_DO_SERVIDOR = {
  titulo: "O servidor teve um problema",
  motivo: "O erro foi do nosso lado, não da sua conexão.",
  solucao: "Aguarde alguns instantes e tente de novo. Se continuar, avise a equipe.",
  acao: "tentar",
};

function inesperado(codigo) {
  return {
    titulo: "Não foi possível carregar suas ocorrências",
    motivo: `O pedido falhou por um motivo inesperado (código: ${codigo}).`,
    solucao: "Recarregue a página e tente de novo. Se continuar, avise a equipe.",
    acao: "tentar",
  };
}

// Traduz o erro do axios em motivo + solução para quem usa o app. Nunca lança.
export function descreverFalhaDeCarga(erro) {
  const status = erro?.response?.status;
  if (status === 401) return SESSAO_EXPIRADA;
  if (status === 403) return ACESSO_NEGADO;
  if (status === 429) return MUITAS_TENTATIVAS;
  if (status >= 500) return ERRO_DO_SERVIDOR;
  if (status === undefined && CODIGOS_DE_REDE.includes(erro?.code)) return SEM_CONEXAO;
  return inesperado(status ?? "sem resposta");
}
