import { useCallback, useState } from "react";

export const CHAVE_EXPLICACAO_LOCALIZACAO = "perimetro.localizacaoExplicada";

function explicacaoJaAceita() {
  try {
    return localStorage.getItem(CHAVE_EXPLICACAO_LOCALIZACAO) === "1";
  } catch {
    return false;
  }
}

async function permissaoJaConcedida() {
  try {
    const status = await navigator.permissions?.query({ name: "geolocation" });
    return status?.state === "granted";
  } catch {
    return false;
  }
}

// Antes do pedido nativo do navegador, explica no estilo do site por que usamos a localização.
export function useExplicacaoLocalizacao(aoPermitir) {
  const [aberto, setAberto] = useState(false);

  const pedir = useCallback(async () => {
    if (explicacaoJaAceita() || (await permissaoJaConcedida())) {
      aoPermitir();
      return;
    }
    setAberto(true);
  }, [aoPermitir]);

  const permitir = useCallback(() => {
    try {
      localStorage.setItem(CHAVE_EXPLICACAO_LOCALIZACAO, "1");
    } catch {
      // sem localStorage (modo privado restrito): só não lembra a escolha
    }
    setAberto(false);
    aoPermitir();
  }, [aoPermitir]);

  const recusar = useCallback(() => setAberto(false), []);

  return { pedir, aberto, permitir, recusar };
}
