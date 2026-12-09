import { useCallback, useEffect, useRef, useState } from "react";
import { buscarMinhasOcorrencias } from "../services/usuarioService";

const TAMANHO_PAGINA = 20;

// Guarda o erro rejeitado (para a tela explicar o motivo); valor vazio ainda conta como falha.
function comoErro(falha) {
  return falha ?? new Error("falha desconhecida");
}

// `status`: undefined (todas), "VISIVEL" ou "OCULTA".
export function useMinhasOcorrencias() {
  const [status, setStatus] = useState(undefined);
  const [itens, setItens] = useState([]);
  const [total, setTotal] = useState(0);
  const [proximaPagina, setProximaPagina] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  // Cada busca ganha um número; só a mais recente pode mexer no estado (filtro trocado no meio do voo).
  const geracao = useRef(0);
  // Há uma página pedida e ainda sem resposta; vale também para dois cliques no mesmo instante.
  const emVoo = useRef(false);

  // Primeira página (e ao trocar o filtro ou tentar de novo).
  useEffect(() => {
    const minha = ++geracao.current;
    emVoo.current = false;
    buscarMinhasOcorrencias({ status, pagina: 0, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (minha !== geracao.current) return;
        setItens(resposta.itens);
        setTotal(resposta.total);
        setProximaPagina(1);
      })
      .catch((falha) => minha === geracao.current && setErro(comoErro(falha)))
      .finally(() => minha === geracao.current && setCarregando(false));
  }, [status, tentativa]);

  const mudarStatus = useCallback((novo) => {
    // Invalida na hora qualquer "carregar mais" do filtro anterior.
    geracao.current += 1;
    emVoo.current = false;
    setItens([]);
    setTotal(0);
    setErro(false);
    setCarregando(true);
    setStatus(novo || undefined);
  }, []);

  const carregarMais = useCallback(() => {
    if (emVoo.current) return Promise.resolve();
    emVoo.current = true;
    const minha = ++geracao.current;
    setCarregando(true);
    setErro(false);
    return buscarMinhasOcorrencias({ status, pagina: proximaPagina, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (minha !== geracao.current) return;
        setItens((atuais) => [...atuais, ...resposta.itens]);
        setTotal(resposta.total);
        setProximaPagina(proximaPagina + 1);
      })
      .catch((falha) => minha === geracao.current && setErro(comoErro(falha)))
      .finally(() => {
        if (minha !== geracao.current) return;
        emVoo.current = false;
        setCarregando(false);
      });
  }, [status, proximaPagina]);

  const tentarNovamente = useCallback(() => {
    if (itens.length > 0) return carregarMais();
    setErro(false);
    setCarregando(true);
    setTentativa((n) => n + 1);
    return undefined;
  }, [itens.length, carregarMais]);

  const remover = useCallback((id) => {
    setItens((atuais) => atuais.filter((o) => o.id !== id));
    setTotal((t) => Math.max(0, t - 1));
  }, []);

  const atualizar = useCallback((id, alteracoes) => {
    setItens((atuais) => atuais.map((o) => (o.id === id ? { ...o, ...alteracoes } : o)));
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
    remover,
    atualizar,
  };
}
