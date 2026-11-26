import { corDoTrecho } from "../../config/indiceConfig";
import Card from "../ui/Card";

const FAIXAS = [
  { chave: "ruim", rotulo: "Ruim", classificacao: "RUIM" },
  { chave: "medio", rotulo: "Médio", classificacao: "MEDIO" },
  { chave: "bom", rotulo: "Bom", classificacao: "BOM" },
  { chave: "semAvaliacao", rotulo: "Sem avaliações", classificacao: null },
];

export default function DistribuicaoFaixas({ distribuicao }) {
  const total = FAIXAS.reduce((soma, faixa) => soma + distribuicao[faixa.chave], 0);

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-texto">Trechos por faixa do índice</h2>
      {total === 0 ? (
        <p className="mt-3 text-sm text-texto-mute">Nenhum trecho cadastrado neste filtro.</p>
      ) : (
        <>
          <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-base-4" aria-hidden="true">
            {FAIXAS.map((faixa) => (
              <div
                key={faixa.chave}
                style={{
                  width: `${(distribuicao[faixa.chave] / total) * 100}%`,
                  backgroundColor: corDoTrecho(faixa.classificacao),
                }}
              />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-texto">
            {FAIXAS.map((faixa) => (
              <li key={faixa.chave} className="flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: corDoTrecho(faixa.classificacao) }}
                  aria-hidden="true"
                />
                <span>{`${faixa.rotulo}: ${distribuicao[faixa.chave]}`}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}