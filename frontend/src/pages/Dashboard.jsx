import { useState } from "react";
import BarrasPorItem from "../components/dashboard/BarrasPorItem";
import CartaoIndicador from "../components/dashboard/CartaoIndicador";
import DistribuicaoFaixas from "../components/dashboard/DistribuicaoFaixas";
import FiltrosDashboard from "../components/dashboard/FiltrosDashboard";
import GraficoHistorico from "../components/dashboard/GraficoHistorico";
import OcorrenciasDoDashboard from "../components/dashboard/OcorrenciasDoDashboard";
import TrechosCriticos from "../components/dashboard/TrechosCriticos";
import Button from "../components/ui/Button";
import Skeleton from "../components/ui/Skeleton";
import { rotuloDaDimensao } from "../config/dashboardConfig";
import { corDoTrecho, formatarIndice, rotuloDaClassificacao, tomDaClassificacao } from "../config/indiceConfig";
import { useCategorias } from "../hooks/useCategorias";
import { useHistoricoTrecho } from "../hooks/useHistoricoTrecho";
import { useIndicadores } from "../hooks/useIndicadores";
import { useRegioes } from "../hooks/useRegioes";
import { useTrechosCriticos } from "../hooks/useTrechosCriticos";

const FILTROS_INICIAIS = { regiaoId: "", dimensao: "", categoriaId: "" };

export default function Dashboard() {
  const [filtros, setFiltros] = useState(FILTROS_INICIAIS);
  const [trechoEscolhido, setTrechoEscolhido] = useState(null);
  const { regioes } = useRegioes();
  const { categorias } = useCategorias();
  const { dados: indicadores, carregando, erro, tentarNovamente } = useIndicadores(filtros.regiaoId);

  const criticos = useTrechosCriticos({ regiaoId: filtros.regiaoId, dimensao: filtros.dimensao });
  const historico = useHistoricoTrecho(trechoEscolhido);

  function mudarFiltro(campo, valor) {
    if (campo === "regiaoId") setTrechoEscolhido(null);
    setFiltros((atuais) => ({ ...atuais, [campo]: valor }));
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-12">
      <header>
        <h1 className="text-2xl font-semibold text-texto">Dashboard</h1>
        <p className="mt-1 text-sm text-texto-mute">
          Indicadores do Índice de Caminhabilidade a partir das avaliações e dos problemas reportados.
        </p>
      </header>

      <FiltrosDashboard regioes={regioes} categorias={categorias} valores={filtros} aoMudar={mudarFiltro} />

      {erro && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-indice-ruim">
          <span>Não foi possível carregar os indicadores.</span>
          <Button variante="secundario" onClick={tentarNovamente}>
            Tentar de novo
          </Button>
        </div>
      )}

      {carregando && !indicadores && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton variante="cartao" quantidade={4} className="contents!" />
        </div>
      )}

      {indicadores && (
        <div
          aria-busy={carregando}
          className={`flex flex-col gap-6 transition-opacity ${carregando ? "opacity-60" : ""}`}
        >
          {carregando && (
            <p role="status" className="text-sm text-texto-mute">
              Atualizando...
            </p>
          )}
          <section aria-label="Resumo" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <CartaoIndicador
              titulo="Índice médio"
              valor={formatarIndice(indicadores.indiceMedio)}
              tom={tomDaClassificacao(indicadores.classificacaoMedia)}
              rotuloTom={rotuloDaClassificacao(indicadores.classificacaoMedia)}
              detalhe="média dos trechos avaliados"
            />
            <CartaoIndicador
              titulo="Trechos avaliados"
              valor={`${indicadores.trechosAvaliados} de ${indicadores.totalTrechos}`}
            />
            <CartaoIndicador titulo="Avaliações" valor={String(indicadores.totalAvaliacoes)} />
            <CartaoIndicador titulo="Problemas reportados" valor={String(indicadores.totalOcorrencias)} />
          </section>

          <section aria-label="Distribuição e médias" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <DistribuicaoFaixas distribuicao={indicadores.distribuicao} />
            <BarrasPorItem
              titulo="Média por dimensão"
              maximo={10}
              vazio="Ainda não há avaliações neste filtro."
              itens={indicadores.mediasPorDimensao
                .filter((m) => m.media !== undefined && m.media !== null)
                .map((m) => ({
                  id: m.dimensao,
                  rotulo: rotuloDaDimensao(m.dimensao),
                  valor: Number(m.media),
                  texto: formatarIndice(m.media),
                  cor: corDoTrecho(m.classificacao),
                }))}
            />
            <BarrasPorItem
              titulo="Regiões, da pior para a melhor"
              maximo={10}
              vazio="Nenhuma região com trechos neste filtro."
              itens={indicadores.regioes.map((r) => ({
                id: r.regiaoId ?? "sem-regiao",
                rotulo: r.nome,
                valor: r.indiceMedio === undefined || r.indiceMedio === null ? 0 : Number(r.indiceMedio),
                texto:
                  r.indiceMedio === undefined || r.indiceMedio === null
                    ? `sem avaliações (${r.totalTrechos === 1 ? "1 trecho" : `${r.totalTrechos} trechos`})`
                    : `${formatarIndice(r.indiceMedio)} · ${r.trechosAvaliados} de ${r.totalTrechos} avaliados`,
                cor: corDoTrecho(r.classificacao),
              }))}
            />
            <BarrasPorItem
              titulo="Problemas reportados por categoria"
              maximo={Math.max(1, ...indicadores.ocorrenciasPorCategoria.map((c) => c.total))}
              vazio="Nenhum problema reportado neste filtro."
              itens={indicadores.ocorrenciasPorCategoria.map((c) => ({
                id: c.categoriaId,
                rotulo: c.nome,
                valor: c.total,
                texto: String(c.total),
                cor: corDoTrecho(null),
              }))}
            />
          </section>
        </div>
      )}

      <section aria-label="Trechos críticos" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TrechosCriticos
          // useDadosRemotos mantém os dados antigos ao recarregar: sem isto o ranking antigo apareceria sob o novo título
          trechos={criticos.carregando ? null : criticos.dados}
          dimensao={filtros.dimensao}
          carregando={criticos.carregando}
          erro={criticos.erro}
          aoTentarNovamente={criticos.tentarNovamente}
          aoEscolher={setTrechoEscolhido}
          escolhidoId={trechoEscolhido}
        />
        {trechoEscolhido && (
          <GraficoHistorico
            // useDadosRemotos mantém os dados antigos ao recarregar: sem isto o gráfico mostraria o trecho anterior
            historico={historico.carregando ? null : historico.dados}
            carregando={historico.carregando}
            erro={historico.erro}
            aoTentarNovamente={historico.tentarNovamente}
            aoFechar={() => setTrechoEscolhido(null)}
          />
        )}
      </section>

      <section aria-label="Ocorrências">
        <OcorrenciasDoDashboard regiaoId={filtros.regiaoId} categoriaId={filtros.categoriaId} />
      </section>
    </div>
  );
}
