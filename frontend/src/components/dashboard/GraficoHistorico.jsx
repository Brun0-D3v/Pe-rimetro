import { X } from "lucide-react";
import { COR_SEM_AVALIACAO, formatarIndice } from "../../config/indiceConfig";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Skeleton from "../ui/Skeleton";

const LARGURA = 560;
const ALTURA = 200;
const MARGEM = { topo: 12, direita: 16, baixo: 24, esquerda: 32 };

function formatarData(iso) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function coordenadas(pontos) {
  const larguraUtil = LARGURA - MARGEM.esquerda - MARGEM.direita;
  const alturaUtil = ALTURA - MARGEM.topo - MARGEM.baixo;
  return pontos.map((ponto, i) => ({
    x: MARGEM.esquerda + (pontos.length === 1 ? larguraUtil / 2 : (i / (pontos.length - 1)) * larguraUtil),
    y: MARGEM.topo + alturaUtil - (Number(ponto.indice) / 10) * alturaUtil,
  }));
}

export default function GraficoHistorico({ historico, carregando, erro, aoTentarNovamente, aoFechar }) {
  const pontos = historico?.pontos ?? [];
  const posicoes = coordenadas(pontos);
  const descricao =
    pontos.length > 1
      ? `Índice acumulado de ${formatarIndice(pontos[0].indice)} para ${formatarIndice(pontos[pontos.length - 1].indice)} em ${pontos.length} avaliações`
      : "Índice com uma única avaliação";

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-semibold text-texto">
          {historico ? `Histórico: ${historico.trechoNome}` : "Histórico do trecho"}
        </h2>
        <Button variante="fantasma" onClick={aoFechar} aria-label="Fechar histórico">
          <X size={16} />
          Fechar
        </Button>
      </div>

      {erro && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm text-indice-ruim">
          <span>Não foi possível carregar o histórico.</span>
          <Button variante="secundario" onClick={aoTentarNovamente}>
            Tentar de novo
          </Button>
        </div>
      )}

      {carregando && !historico && !erro && <Skeleton variante="cartao" className="mt-3" />}

      {historico && pontos.length === 0 && (
        <p className="mt-3 text-sm text-texto-mute">Este trecho ainda não tem avaliações.</p>
      )}

      {historico && pontos.length > 0 && (
        <>
          {pontos.length === 1 && (
            <p className="mt-3 text-sm text-texto-mute">
              Só há uma avaliação: a evolução aparece a partir da segunda.
            </p>
          )}
          <svg
            role="img"
            aria-label={descricao}
            viewBox={`0 0 ${LARGURA} ${ALTURA}`}
            className="mt-3 w-full max-w-2xl text-texto-mute"
          >
            {[0, 5, 10].map((marca) => {
              const y = MARGEM.topo + (ALTURA - MARGEM.topo - MARGEM.baixo) * (1 - marca / 10);
              return (
                <g key={marca}>
                  <line x1={MARGEM.esquerda} x2={LARGURA - MARGEM.direita} y1={y} y2={y} stroke="currentColor" strokeOpacity="0.25" />
                  <text x={MARGEM.esquerda - 6} y={y + 4} textAnchor="end" fontSize="11" fill="currentColor">
                    {marca}
                  </text>
                </g>
              );
            })}
            <polyline
              fill="none"
              stroke={COR_SEM_AVALIACAO}
              strokeWidth="2"
              points={posicoes.map((p) => `${p.x},${p.y}`).join(" ")}
            />
            {posicoes.map((p, i) => (
              <circle key={pontos[i].criadoEm + i} cx={p.x} cy={p.y} r="3.5" fill={COR_SEM_AVALIACAO} />
            ))}
          </svg>

          <table className="mt-3 w-full max-w-2xl text-left text-sm">
            <caption className="sr-only">Índice acumulado a cada avaliação</caption>
            <thead>
              <tr className="text-xs text-texto-mute">
                <th scope="col" className="py-1 pr-4 font-medium">Data</th>
                <th scope="col" className="py-1 pr-4 font-medium">Índice</th>
                <th scope="col" className="py-1 font-medium">Avaliações</th>
              </tr>
            </thead>
            <tbody>
              {pontos.map((ponto, i) => (
                <tr key={ponto.criadoEm + i} className="border-t border-base-4 text-texto">
                  <td className="py-1 pr-4">{formatarData(ponto.criadoEm)}</td>
                  <td className="py-1 pr-4">{formatarIndice(ponto.indice)}</td>
                  <td className="py-1">{ponto.totalAvaliacoes}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-texto-mute">
            O índice é recalculado a cada avaliação, na ordem em que cada pessoa avaliou pela primeira vez. Quem
            reavalia substitui a própria nota: versões antigas não ficam guardadas.
          </p>
        </>
      )}
    </Card>
  );
}
