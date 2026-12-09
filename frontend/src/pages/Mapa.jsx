import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import Card from "../components/ui/Card";
import MapaMapLibre from "../components/mapa/MapaMapLibre";
import PainelDetalheTrecho from "../components/mapa/PainelDetalheTrecho";
import CabecalhoMapa from "../components/mapa/CabecalhoMapa";
import PainelFiltros from "../components/mapa/PainelFiltros";
import LegendaMapa from "../components/mapa/LegendaMapa";
import AvisoLocalizacao from "../components/mapa/AvisoLocalizacao";
import CamadaDesenhoTrecho from "../components/mapa/CamadaDesenhoTrecho";
import PainelMapa from "../components/mapa/PainelMapa";
import PainelNovoTrecho from "../components/mapa/PainelNovoTrecho";
import ModalExplicacaoLocalizacao from "../components/mapa/ModalExplicacaoLocalizacao";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import ConviteLogin from "../components/mapa/ConviteLogin";
import { useAuth } from "../hooks/useAuth";
import { useDesenhoTrecho } from "../hooks/useDesenhoTrecho";
import { useExplicacaoLocalizacao } from "../hooks/useExplicacaoLocalizacao";
import { useLocalizacao } from "../hooks/useLocalizacao";
import { useToast } from "../hooks/useToast";
import { useContagemOcorrencias } from "../hooks/useContagemOcorrencias";
import { useTrechos } from "../hooks/useTrechos";
import { useRegioes } from "../hooks/useRegioes";
import { criarTrecho } from "../services/trechoService";
import { pontoMedio } from "../utils/geometria";

// Abaixo do breakpoint `sm` do Tailwind (640px). Sem matchMedia (testes), conta como tela grande.
function telaPequena() {
  return typeof window !== "undefined" && window.matchMedia?.("(max-width: 639px)").matches === true;
}

function MapaConteudo() {
  const { tema } = useTheme();
  const [regiaoSelecionadaId, setRegiaoSelecionadaId] = useState(null);
  const [trechoSelecionado, setTrechoSelecionado] = useState(null);
  // No celular o painel de filtros começa recolhido, para não cobrir o mapa.
  const [recolhido, setRecolhido] = useState(telaPequena);
  const [mostrarInativos, setMostrarInativos] = useState(true);
  const [busca, setBusca] = useState("");
  const [focoBusca, setFocoBusca] = useState(null);
  // Incrementa a cada ocorrência registrada; marcadores e lista de ocorrências recarregam quando muda.
  const [versaoOcorrencias, setVersaoOcorrencias] = useState(0);

  const { trechos, carregando, erro, atualizarTrecho, adicionarTrecho } = useTrechos(regiaoSelecionadaId || undefined);
  const { regioes } = useRegioes();
  const contagemOcorrencias = useContagemOcorrencias(versaoOcorrencias);

  // `/app?trecho=<id>` (ex.: "Ver no mapa" no perfil) abre o trecho assim que os trechos carregam.
  // Ajuste de estado durante a renderização, e só uma vez, para não brigar com o usuário depois.
  const [parametrosUrl] = useSearchParams();
  const trechoPedidoNaUrl = parametrosUrl.get("trecho");
  const [urlAplicada, setUrlAplicada] = useState(false);
  if (!urlAplicada && trechoPedidoNaUrl && trechos.length > 0) {
    setUrlAplicada(true);
    const pedido = trechos.find((trecho) => trecho.id === trechoPedidoNaUrl);
    if (pedido) {
      setTrechoSelecionado(pedido);
      setFocoBusca(pedido.geometria[0] ?? null);
    }
  }

  const { autenticado } = useAuth();
  const [conviteLogin, setConviteLogin] = useState(false);
  const [desenhando, setDesenhando] = useState(false);
  const [salvandoTrecho, setSalvandoTrecho] = useState(false);
  const toast = useToast();
  const desenho = useDesenhoTrecho();

  const { posicao: posicaoUsuario, precisao, estado: estadoLocalizacao, erro: erroLocalizacao, ativar } =
    useLocalizacao();
  const [pedidoCentralizar, setPedidoCentralizar] = useState(0);
  const aguardandoPrimeiroFix = useRef(false);

  const iniciarLocalizacao = useCallback(() => {
    aguardandoPrimeiroFix.current = true;
    ativar();
  }, [ativar]);
  const explicacao = useExplicacaoLocalizacao(iniciarLocalizacao);

  function aoLocalizar() {
    if (estadoLocalizacao === "ativo" && posicaoUsuario) {
      setPedidoCentralizar((atual) => atual + 1);
      return;
    }
    explicacao.pedir();
  }

  useEffect(() => {
    if (estadoLocalizacao === "ativo" && posicaoUsuario && aguardandoPrimeiroFix.current) {
      aguardandoPrimeiroFix.current = false;
      setPedidoCentralizar((atual) => atual + 1);
    }
  }, [estadoLocalizacao, posicaoUsuario]);

  const trechosVisiveis = useMemo(
    () => (mostrarInativos ? trechos : trechos.filter((trecho) => trecho.status === "ATIVO")),
    [trechos, mostrarInativos]
  );

  const sugestoes = useMemo(() => {
    if (!busca) return [];
    const termo = busca.toLowerCase();
    return trechosVisiveis.filter((trecho) => trecho.nome.toLowerCase().includes(termo)).slice(0, 6);
  }, [busca, trechosVisiveis]);

  function selecionarViaBusca(trecho) {
    setTrechoSelecionado(trecho);
    setFocoBusca(trecho.geometria[0] ?? null);
    setBusca("");
  }

  function aoAvaliarTrecho(trechoAtualizado) {
    atualizarTrecho(trechoAtualizado);
    setTrechoSelecionado(trechoAtualizado);
  }

  function encerrarDesenho() {
    setDesenhando(false);
    desenho.limpar();
  }

  function alternarDesenho() {
    if (desenhando) {
      encerrarDesenho();
      return;
    }
    if (!autenticado) {
      setTrechoSelecionado(null);
      setConviteLogin((aberto) => !aberto);
      return;
    }
    setTrechoSelecionado(null);
    setDesenhando(true);
  }

  async function salvarTrecho({ nome }) {
    setSalvandoTrecho(true);
    try {
      const centro = pontoMedio(desenho.pontos);
      const novoTrecho = await criarTrecho({
        nome,
        geometria: desenho.pontos,
        latitude: centro.lat,
        longitude: centro.lng,
        // A região não é pedida no formulário. Com o filtro de região ativo, o trecho
        // entra nela (para continuar visível no filtro); senão fica sem região.
        regiaoId: regiaoSelecionadaId ?? null,
      });
      adicionarTrecho(novoTrecho);
      setTrechoSelecionado(novoTrecho);
      encerrarDesenho();
      toast.sucesso("Trecho criado.");
    } catch (falha) {
      toast.erro(
        falha.response?.data?.mensagem ?? "Não foi possível salvar o trecho. Verifique a conexão e tente novamente."
      );
    } finally {
      setSalvandoTrecho(false);
    }
  }

  useEffect(() => {
    setFocoBusca(null);
    setTrechoSelecionado(null);
  }, [regiaoSelecionadaId, mostrarInativos]);

  if (carregando && trechos.length === 0) {
    return (
      <div className="relative h-[calc(100dvh-8rem)] w-full overflow-hidden rounded-2xl bg-base-3">
        <h1 className="sr-only">Mapa</h1>
        <div className="absolute inset-0 animate-pulse bg-base-4/40" aria-hidden="true" />
        <div role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-texto-mute">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          Carregando trechos...
        </div>
      </div>
    );
  }

  if (erro) {
    return (
      <Card>
        <h1 className="text-xl font-semibold">Mapa</h1>
        <p className="mt-2 text-texto-mute">
          Não foi possível carregar os trechos. Tente novamente mais tarde.
        </p>
      </Card>
    );
  }

  return (
    <div data-theme={tema} className="relative isolate h-[calc(100dvh-8rem)] w-full">
      <MapaMapLibre
        desenhando={desenhando}
        trechos={trechosVisiveis}
        trechoSelecionadoId={trechoSelecionado?.id}
        onSelecionarTrecho={desenhando ? () => {} : setTrechoSelecionado}
        tema={tema}
        contagemOcorrencias={contagemOcorrencias}
        focoBusca={focoBusca}
        posicaoUsuario={posicaoUsuario}
        precisaoUsuario={precisao}
        pedidoCentralizar={pedidoCentralizar}
        estadoLocalizacao={estadoLocalizacao}
        aoLocalizar={aoLocalizar}
      >
        {desenhando && <CamadaDesenhoTrecho pontos={desenho.pontos} aoAdicionarPonto={desenho.adicionarPonto} />}
      </MapaMapLibre>

      {trechosVisiveis.length === 0 && (
        <p className="absolute left-1/2 top-20 z-[1000] -translate-x-1/2 rounded-full bg-base-3 px-4 py-2 text-sm text-texto-mute shadow-sm">
          Nenhum trecho cadastrado ainda.
        </p>
      )}

      <CabecalhoMapa
        busca={busca}
        aoMudarBusca={setBusca}
        sugestoes={sugestoes}
        aoSelecionarSugestao={selecionarViaBusca}
        desenhando={desenhando}
        aoAlternarDesenho={alternarDesenho}
      />

      <PainelFiltros
        recolhido={recolhido}
        aoAlternarRecolhido={() => setRecolhido((atual) => !atual)}
        regioes={regioes}
        regiaoSelecionadaId={regiaoSelecionadaId}
        aoSelecionarRegiao={setRegiaoSelecionadaId}
        mostrarInativos={mostrarInativos}
        aoAlternarMostrarInativos={() => setMostrarInativos((atual) => !atual)}
      />

      <LegendaMapa className="absolute bottom-6 left-4 z-[1000]" />

      <AvisoLocalizacao
        estado={estadoLocalizacao}
        erro={erroLocalizacao}
        className="absolute bottom-24 left-1/2 z-[1000] -translate-x-1/2"
      />

      {conviteLogin && !autenticado && !desenhando && !trechoSelecionado && (
        <PainelMapa rotulo="Entrar para adicionar trecho" compacto>
          <ConviteLogin mensagem="Entre para adicionar um trecho ao mapa." aoDispensar={() => setConviteLogin(false)} />
        </PainelMapa>
      )}

      {desenhando && (
        <PainelNovoTrecho
          pontos={desenho.pontos}
          comprimento={desenho.comprimento}
          motivoInvalido={desenho.motivoInvalido}
          salvando={salvandoTrecho}
          aoDesfazer={desenho.desfazerPonto}
          aoLimpar={desenho.limpar}
          aoCancelar={encerrarDesenho}
          aoSalvar={salvarTrecho}
        />
      )}

      <ModalExplicacaoLocalizacao
        aberto={explicacao.aberto}
        onPermitir={explicacao.permitir}
        onRecusar={explicacao.recusar}
      />

      <PainelDetalheTrecho
        key={trechoSelecionado?.id}
        trecho={desenhando ? null : trechoSelecionado}
        aoFechar={() => setTrechoSelecionado(null)}
        aoAvaliado={aoAvaliarTrecho}
        aoReportado={() => setVersaoOcorrencias((atual) => atual + 1)}
        versaoOcorrencias={versaoOcorrencias}
      />
    </div>
  );
}

export default function Mapa() {
  return (
    <ThemeProvider>
      <MapaConteudo />
    </ThemeProvider>
  );
}
