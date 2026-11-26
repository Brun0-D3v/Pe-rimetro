import { useEffect, useState } from "react";
import api from "../services/api";

// A <img> não envia o cabeçalho Authorization; imagens que exigem o token são baixadas via axios
// como blob e expostas por uma URL de objeto, revogada ao sair. `caminho` nulo = nada a baixar.
export function useImagemProtegida(caminho) {
  const [estado, setEstado] = useState({ caminho: null, url: null, erro: null });

  useEffect(() => {
    if (!caminho) return undefined;
    let cancelado = false;
    let urlCriada = null;
    api
      .get(caminho, { responseType: "blob" })
      .then((resposta) => {
        if (cancelado) return;
        urlCriada = URL.createObjectURL(resposta.data);
        setEstado({ caminho, url: urlCriada, erro: null });
      })
      .catch((erro) => {
        if (!cancelado) setEstado({ caminho, url: null, erro });
      });
    return () => {
      cancelado = true;
      if (urlCriada) URL.revokeObjectURL(urlCriada);
    };
  }, [caminho]);

  // Enquanto a imagem nova não chega, não devolve a URL da anterior.
  if (!caminho || estado.caminho !== caminho) return { url: null, erro: null };
  return { url: estado.url, erro: estado.erro };
}
