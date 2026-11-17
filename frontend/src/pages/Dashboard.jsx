import { useState } from "react";
import CartaoIndicador from "../components/dashboard/CartaoIndicador";
import FiltrosDashboard from "../components/dashboard/FiltrosDashboard";
import Button from "../components/ui/Button";
import { formatarIndice, rotuloDaClassificacao, tomDaClassificacao } from "../config/indiceConfig";
import { useCategorias } from "../hooks/useCategorias";
import { useIndicadores } from "../hooks/useIndicadores";
import { useRegioes } from "../hooks/useRegioes";

const FILTROS_INICIAIS = { regiaoId: "", dimensao: "", categoriaId: "" };

export default function Dashboard() {
  const [filtros, setFiltros] = useState(FILTROS_INICIAIS);
  const { regioes } = useRegioes();
  const { categorias } = useCategorias();
  const { dados: indicadores, carregando, erro, tentarNovamente } = useIndicadores(filtros.regiaoId);

  function mudarFiltro(campo, valor) {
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

      {carregando && !indicadores && <p className="text-sm text-texto-mute">Carregando indicadores...</p>}

      {indicadores && (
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
      )}
    </div>
  );
}