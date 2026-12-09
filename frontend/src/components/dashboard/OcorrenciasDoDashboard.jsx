import { useOcorrenciasDoDashboard } from "../../hooks/useOcorrenciasDoDashboard";
import FotoOcorrencia from "../ocorrencia/FotoOcorrencia";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Skeleton from "../ui/Skeleton";

// Nunca exibe o autor: a API do Dashboard não o envia.
export default function OcorrenciasDoDashboard({ regiaoId, categoriaId }) {
  const { itens, total, carregando, erro, temMais, carregarMais, tentarNovamente } = useOcorrenciasDoDashboard({
    regiaoId,
    categoriaId,
  });

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-texto">
        Problemas reportados{carregando && itens.length === 0 ? "" : ` (${total})`}
      </h2>

      {erro && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 text-sm text-indice-ruim">
          <span>Não foi possível carregar os problemas reportados.</span>
          <Button variante="secundario" onClick={tentarNovamente}>
            Tentar de novo
          </Button>
        </div>
      )}

      {!erro && !carregando && itens.length === 0 && (
        <p className="mt-3 text-sm text-texto-mute">Nenhum problema reportado neste filtro.</p>
      )}

      {itens.length > 0 && (
        <ul className="mt-3 flex flex-col gap-3">
          {itens.map((item) => (
            <li key={item.id} className="rounded-xl border border-base-4 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-texto">{item.categoria.nome}</span>
                <span className="text-xs text-texto-mute">{new Date(item.criadoEm).toLocaleDateString("pt-BR")}</span>
              </div>
              <p className="text-xs text-texto-mute">{item.trechoNome}</p>
              {item.descricao && <p className="mt-1 text-sm text-texto">{item.descricao}</p>}
              {item.fotos?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {item.fotos.map((foto) => (
                    <FotoOcorrencia key={foto.id} fotoId={foto.id} categoria={item.categoria.nome} />
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {carregando && itens.length === 0 && <Skeleton variante="item" quantidade={3} className="mt-3" />}

      {temMais && !erro && (
        <div className="mt-3">
          <Button variante="secundario" onClick={carregarMais} carregando={carregando && itens.length > 0}>
            Carregar mais
          </Button>
        </div>
      )}
    </Card>
  );
}
