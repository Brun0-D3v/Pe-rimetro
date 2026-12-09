import { rotuloDaDimensao } from "../../config/dashboardConfig";
import { formatarIndice, rotuloDaClassificacao, tomDaClassificacao } from "../../config/indiceConfig";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Skeleton from "../ui/Skeleton";

function textoAvaliacoes(total) {
  return total === 1 ? "1 avaliação" : `${total} avaliações`;
}

export default function TrechosCriticos({ trechos, dimensao, carregando, erro, aoTentarNovamente, aoEscolher, escolhidoId }) {
  const titulo = dimensao
    ? `Trechos mais críticos em ${rotuloDaDimensao(dimensao)}`
    : "Trechos mais críticos";

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-texto">{titulo}</h2>

      {erro && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm text-indice-ruim">
          <span>Não foi possível carregar os trechos.</span>
          <Button variante="secundario" onClick={aoTentarNovamente}>
            Tentar de novo
          </Button>
        </div>
      )}

      {carregando && !trechos && !erro && <Skeleton variante="item" quantidade={3} className="mt-3" />}

      {trechos && trechos.length === 0 && (
        <p className="mt-3 text-sm text-texto-mute">Nenhum trecho avaliado neste filtro.</p>
      )}

      {trechos && trechos.length > 0 && (
        <ol className="mt-3 flex flex-col gap-3">
          {trechos.map((trecho, posicao) => (
            <li
              key={trecho.trechoId}
              className={[
                "flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3",
                trecho.trechoId === escolhidoId ? "border-primary-light" : "border-base-4",
              ].join(" ")}
            >
              <div>
                <p className="text-sm font-semibold text-texto">
                  <span className="text-texto-mute">{posicao + 1}. </span>
                  {trecho.nome}
                </p>
                <p className="text-xs text-texto-mute">
                  {trecho.regiaoNome ?? "Sem região"} · {textoAvaliacoes(trecho.totalAvaliacoes)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tom={tomDaClassificacao(trecho.classificacao)}>
                  {`${formatarIndice(trecho.valor)} · ${rotuloDaClassificacao(trecho.classificacao)}`}
                </Badge>
                <Button
                  variante="secundario"
                  onClick={() => aoEscolher(trecho.trechoId)}
                  aria-label={`Ver histórico de ${trecho.nome}`}
                >
                  Ver histórico
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
