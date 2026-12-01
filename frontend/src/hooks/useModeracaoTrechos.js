import { useCallback, useEffect, useRef, useState } from "react";
import { listarTrechosParaModeracao } from "../services/trechoService";

const TAMANHO_PAGINA = 20;

// `status`: undefined (todos), "ATIVO" ou "INATIVO".
export function useModeracaoTrechos() {
  const [status, setStatus] = useState(undefined);
  const [itens, setItens] = useState([]);
  const [total, setTotal] = useState(0);
  const [proximaPagina, setProximaPagina] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  // Senha da requisição mais recente: respostas antigas são descartadas.
  const senha = useRef(0);
  const invalidar = useCallback(() => {
    senha.current += 1;
  }, []);

  useEffect(() => {
    const minha = ++senha.current;
    listarTrechosParaModeracao({ status, pagina: 0, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (minha !== senha.current) return;
        setItens(resposta.itens);
        setTotal(resposta.total);
        setProximaPagina(1);
      })
      .catch(() => minha === senha.current && setErro(true))
      .finally(() => minha === senha.current && setCarregando(false));
    return invalidar;
  }, [status, tentativa, invalidar]);

  const mudarStatus = useCallback((novo) => {
    setItens([]);
    setTotal(0);
    setErro(false);
    setCarregando(true);
    setStatus(novo || undefined);
  }, []);

  const carregarMais = useCallback(() => {
    const minha = ++senha.current;
    setCarregando(true);
    setErro(false);
    return listarTrechosParaModeracao({ status, pagina: proximaPagina, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (minha !== senha.current) return;
        setItens((atuais) => [...atuais, ...resposta.itens]);
        setTotal(resposta.total);
        setProximaPagina(proximaPagina + 1);
      })
      .catch(() => minha === senha.current && setErro(true))
      .finally(() => minha === senha.current && setCarregando(false));
  }, [status, proximaPagina]);

  const tentarNovamente = useCallback(() => {
    if (itens.length > 0) return carregarMais();
    setErro(false);
    setCarregando(true);
    setTentativa((n) => n + 1);
    return undefined;
  }, [itens.length, carregarMais]);

  // Atualiza o item no lugar (sem recarregar a lista).
  const atualizar = useCallback((id, alteracoes) => {
    setItens((atuais) => atuais.map((t) => (t.id === id ? { ...t, ...alteracoes } : t)));
  }, []);

  return {
    itens,
    total,
    status,
    carregando,
    erro,
    temMais: itens.length < total,
    mudarStatus,
    carregarMais,
    tentarNovamente,
    atualizar,
  };
}
