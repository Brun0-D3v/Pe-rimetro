import { useCallback, useEffect, useState } from "react";
import { buscarMinhasAvaliacoes } from "../services/usuarioService";

const TAMANHO_PAGINA = 20;

export function useMinhasAvaliacoes() {
  const [itens, setItens] = useState([]);
  const [total, setTotal] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    // Só dispara a primeira busca; o estado inicial já é "carregando".
    buscarMinhasAvaliacoes({ pagina: 0, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        setItens(resposta.itens);
        setTotal(resposta.total);
      })
      .catch(() => setErro(true))
      .finally(() => setCarregando(false));
  }, []);

  // A página pedida sai do tamanho da lista: depois de uma exclusão, pede de novo a página
  // que contém o primeiro item ainda não visto. Itens repetidos são ignorados.
  const carregarMais = useCallback(() => {
    setCarregando(true);
    setErro(false);
    const pagina = Math.floor(itens.length / TAMANHO_PAGINA);
    return buscarMinhasAvaliacoes({ pagina, tamanho: TAMANHO_PAGINA })
      .then((resposta) => {
        const vistos = new Set(itens.map((a) => a.id));
        const novos = resposta.itens.filter((a) => !vistos.has(a.id));
        setItens((atuais) => {
          const presentes = new Set(atuais.map((a) => a.id));
          return [...atuais, ...novos.filter((a) => !presentes.has(a.id))];
        });
        // Nenhum item novo: encerra o "Carregar mais" em vez de deixar um botão sem efeito.
        setTotal(novos.length === 0 ? itens.length : resposta.total);
      })
      .catch(() => setErro(true))
      .finally(() => setCarregando(false));
  }, [itens]);

  // Lista vazia pede a página 0; senão, repete o "Carregar mais".
  const tentarNovamente = carregarMais;

  // Tira da lista a avaliação excluída, sem recarregar.
  const remover = useCallback((id) => {
    setItens((atuais) => atuais.filter((a) => a.id !== id));
    setTotal((atual) => Math.max(0, atual - 1));
  }, []);

  return { itens, total, carregando, erro, temMais: itens.length < total, carregarMais, tentarNovamente, remover };
}
