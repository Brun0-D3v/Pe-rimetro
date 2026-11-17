import { useEffect, useRef, useState } from "react";
import { buscarOcorrenciasDoDashboard } from "../services/dashboardService";

const TAMANHO_PAGINA = 10;
const LISTA_VAZIA = { chave: null, tentativa: -1, itens: [], total: 0, proximaPagina: 0, erro: false, paginaFalha: 0, ocupado: false };

// A lista guardada só vale se for do filtro (chave) e da tentativa atuais: assim, ao trocar o filtro,
// os itens do filtro anterior somem sem precisar de setState síncrono dentro do efeito.
export function useOcorrenciasDoDashboard({ regiaoId, categoriaId }) {
  const chave = `${regiaoId}|${categoriaId}`;
  const [lista, setLista] = useState(LISTA_VAZIA);
  const [tentativa, setTentativa] = useState(0);
  // Cada busca ganha um número; só a mais recente pode mexer no estado (filtro trocado no meio do voo).
  const geracao = useRef(0);

  useEffect(() => {
    const minha = ++geracao.current;
    buscarOcorrenciasDoDashboard({ regiaoId, categoriaId, pagina: 0, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (minha !== geracao.current) return;
        setLista({ ...LISTA_VAZIA, chave, tentativa, itens: resposta.itens, total: resposta.total, proximaPagina: 1 });
      })
      .catch(() => {
        if (minha === geracao.current) setLista({ ...LISTA_VAZIA, chave, tentativa, erro: true });
      });
  }, [regiaoId, categoriaId, chave, tentativa]);

  const atual = lista.chave === chave && lista.tentativa === tentativa;

  function carregarPagina(pagina) {
    const minha = ++geracao.current;
    setLista((l) => ({ ...l, erro: false, ocupado: true }));
    buscarOcorrenciasDoDashboard({ regiaoId, categoriaId, pagina, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        if (minha !== geracao.current) return;
        setLista((l) => ({
          ...l,
          itens: [...l.itens, ...resposta.itens],
          total: resposta.total,
          proximaPagina: pagina + 1,
          ocupado: false,
        }));
      })
      .catch(() => {
        if (minha === geracao.current) setLista((l) => ({ ...l, erro: true, paginaFalha: pagina, ocupado: false }));
      });
  }

  const itens = atual ? lista.itens : [];
  const total = atual ? lista.total : 0;

  return {
    itens,
    total,
    carregando: !atual || lista.ocupado,
    erro: atual && lista.erro,
    temMais: itens.length < total,
    carregarMais: () => carregarPagina(lista.proximaPagina),
    // Repete a página que falhou: a primeira refaz a busca inicial, as seguintes só a página perdida.
    tentarNovamente: () => (lista.paginaFalha > 0 ? carregarPagina(lista.paginaFalha) : setTentativa((t) => t + 1)),
  };
}
