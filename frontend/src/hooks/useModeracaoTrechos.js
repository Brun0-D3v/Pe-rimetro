import { useCallback, useEffect, useRef, useState } from "react";
import { listarTrechosParaModeracao } from "../services/trechoService";

const TAMANHO_PAGINA = 20;

// `status`: undefined (todos), "ATIVO" ou "INATIVO".
export function useModeracaoTrechos() {
  const [status, setStatus] = useState(undefined);
  const [itens, setItens] = useState([]);
  const [total, setTotal] = useState(0);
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

  // A página pedida sai do tamanho da lista: depois que um item sai do filtro, pede de novo a
  // página que contém o primeiro item ainda não visto. Itens repetidos (ex.: trecho novo no
  // topo empurrando a lista) são ignorados.
  const carregarMais = useCallback(() => {
    const minha = ++senha.current;
    setCarregando(true);
    setErro(false);
    const pagina = Math.floor(itens.length / TAMANHO_PAGINA);
    return listarTrechosParaModeracao({ status, pagina, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (minha !== senha.current) return;
        const vistos = new Set(itens.map((t) => t.id));
        const novos = resposta.itens.filter((t) => !vistos.has(t.id));
        setItens((atuais) => {
          const presentes = new Set(atuais.map((t) => t.id));
          return [...atuais, ...novos.filter((t) => !presentes.has(t.id))];
        });
        // Nenhum item novo: encerra o "Carregar mais" em vez de deixar um botão sem efeito.
        setTotal(novos.length === 0 ? itens.length : resposta.total);
      })
      .catch(() => minha === senha.current && setErro(true))
      .finally(() => minha === senha.current && setCarregando(false));
  }, [status, itens]);

  const tentarNovamente = useCallback(() => {
    if (itens.length > 0) return carregarMais();
    setErro(false);
    setCarregando(true);
    setTentativa((n) => n + 1);
    return undefined;
  }, [itens.length, carregarMais]);

  // Atualiza o item no lugar (sem recarregar a lista). Com filtro de status ativo, o item que
  // deixa de atender o filtro (ex.: inativado em "Ativos") sai da lista e do total.
  const atualizar = useCallback(
    (id, alteracoes) => {
      if (status && alteracoes.status && alteracoes.status !== status) {
        setItens((atuais) => atuais.filter((t) => t.id !== id));
        setTotal((atual) => Math.max(0, atual - 1));
        return;
      }
      setItens((atuais) => atuais.map((t) => (t.id === id ? { ...t, ...alteracoes } : t)));
    },
    [status]
  );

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
