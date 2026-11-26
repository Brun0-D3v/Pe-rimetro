import { useEffect, useState } from "react";

// `buscar` precisa ser estável (useCallback): quando ele muda, a busca é refeita e a resposta
// da busca anterior é descartada, para um filtro lento nunca sobrescrever um mais novo.
// `carregando` é derivado: a resposta guardada só vale se for da busca/tentativa atuais.
export function useDadosRemotos(buscar) {
  const [resposta, setResposta] = useState({ buscar: null, tentativa: -1, dados: null, erro: false });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    buscar()
      .then((dados) => {
        if (ativo) setResposta({ buscar, tentativa, dados, erro: false });
      })
      .catch(() => {
        if (ativo) setResposta({ buscar, tentativa, dados: null, erro: true });
      });
    return () => {
      ativo = false;
    };
  }, [buscar, tentativa]);

  const atual = resposta.buscar === buscar && resposta.tentativa === tentativa;
  return {
    dados: resposta.dados,
    carregando: !atual,
    erro: atual && resposta.erro,
    tentarNovamente: () => setTentativa((t) => t + 1),
  };
}