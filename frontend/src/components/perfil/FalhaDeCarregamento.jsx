import { Link } from "react-router-dom";
import { descreverFalhaDeCarga } from "../../utils/falhaDeCarga";
import Button from "../ui/Button";

// Explica por que a lista não carregou e o que a pessoa pode fazer a respeito.
export default function FalhaDeCarregamento({ erro, aoTentarNovamente }) {
  const { titulo, motivo, solucao, acao } = descreverFalhaDeCarga(erro);

  return (
    <div role="alert" className="mt-4 flex flex-col gap-2 rounded-xl border border-base-4 p-4 text-sm">
      <p className="font-medium text-indice-ruim">{titulo}</p>
      <p className="text-texto">{motivo}</p>
      <p className="text-texto-mute">
        <span className="font-medium text-texto">O que fazer:</span> {solucao}
      </p>
      <div className="mt-1">
        {acao === "entrar" ? (
          <Link to="/entrar" className="font-medium text-primary-light hover:underline">
            Entrar novamente
          </Link>
        ) : (
          <Button variante="secundario" onClick={aoTentarNovamente}>
            Tentar de novo
          </Button>
        )}
      </div>
    </div>
  );
}
