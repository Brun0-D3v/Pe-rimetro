package br.com.perimetro.service;

import br.com.perimetro.dto.HistoricoTrechoDto;
import br.com.perimetro.dto.IndicadoresDto;
import br.com.perimetro.dto.IndicadoresDto.Distribuicao;
import br.com.perimetro.dto.IndicadoresDto.IndicadorRegiao;
import br.com.perimetro.dto.IndicadoresDto.MediaDimensao;
import br.com.perimetro.dto.IndicadoresDto.OcorrenciasPorCategoria;
import br.com.perimetro.dto.TrechoCriticoDto;
import br.com.perimetro.entity.Avaliacao;
import br.com.perimetro.entity.Classificacao;
import br.com.perimetro.entity.Regiao;
import br.com.perimetro.entity.Trecho;
import br.com.perimetro.exception.TrechoNaoEncontradoException;
import br.com.perimetro.repository.AvaliacaoRepository;
import br.com.perimetro.repository.AvaliacaoRepository.MediasPorDimensao;
import br.com.perimetro.repository.AvaliacaoRepository.ResumoDoTrecho;
import br.com.perimetro.repository.OcorrenciaRepository;
import br.com.perimetro.repository.TrechoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class DashboardService {

    private static final int LIMITE_PADRAO = 10;
    private static final int LIMITE_MAXIMO = 50;
    private static final int MAXIMO_DE_PONTOS = 200;
    private static final String NOME_SEM_REGIAO = "Sem região";

    private final TrechoRepository trechoRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final OcorrenciaRepository ocorrenciaRepository;

    public DashboardService(TrechoRepository trechoRepository, AvaliacaoRepository avaliacaoRepository,
                            OcorrenciaRepository ocorrenciaRepository) {
        this.trechoRepository = trechoRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.ocorrenciaRepository = ocorrenciaRepository;
    }

    @Transactional(readOnly = true)
    public IndicadoresDto indicadores(UUID regiaoId) {
        List<Trecho> trechos = trechoRepository.buscarAtivos(regiaoId);
        List<Trecho> avaliados = trechos.stream().filter(t -> t.getIndiceAtual() != null).toList();

        BigDecimal indiceMedio = media(avaliados);
        List<OcorrenciasPorCategoria> porCategoria = ocorrenciaRepository.contarVisiveisPorCategoria(regiaoId).stream()
                .map(c -> new OcorrenciasPorCategoria(c.getCategoriaId(), c.getCategoriaNome(), c.getTotal()))
                .toList();

        return new IndicadoresDto(
                trechos.size(),
                avaliados.size(),
                avaliacaoRepository.contarAtivas(regiaoId),
                indiceMedio,
                Classificacao.de(indiceMedio),
                distribuicao(trechos),
                mediasPorDimensao(regiaoId),
                porCategoria.stream().mapToLong(OcorrenciasPorCategoria::total).sum(),
                porCategoria,
                regioes(trechos));
    }

    @Transactional(readOnly = true)
    public List<TrechoCriticoDto> trechosCriticos(Dimensao dimensao, UUID regiaoId, int limite) {
        int tamanho = limite < 1 ? LIMITE_PADRAO : Math.min(limite, LIMITE_MAXIMO);
        return avaliacaoRepository.resumirTrechosAvaliados(regiaoId).stream()
                .map(resumo -> paraCritico(resumo, dimensao))
                .sorted(Comparator.comparing(TrechoCriticoDto::valor).thenComparing(TrechoCriticoDto::nome))
                .limit(tamanho)
                .toList();
    }

    private static TrechoCriticoDto paraCritico(ResumoDoTrecho resumo, Dimensao dimensao) {
        BigDecimal valor = dimensao == null
                ? resumo.getIndice()
                : BigDecimal.valueOf(dimensao.mediaDe(resumo)).setScale(2, RoundingMode.HALF_UP);
        return new TrechoCriticoDto(resumo.getTrechoId(), resumo.getTrechoNome(), resumo.getRegiaoNome(), valor,
                Classificacao.de(valor), resumo.getTotal());
    }

    @Transactional(readOnly = true)
    public HistoricoTrechoDto historico(UUID trechoId) {
        Trecho trecho = trechoRepository.findById(trechoId)
                .orElseThrow(() -> new TrechoNaoEncontradoException("Trecho não encontrado: " + trechoId));
        List<Avaliacao> avaliacoes = avaliacaoRepository.findByTrechoIdOrderByCriadoEmAscIdAsc(trechoId);

        double calcada = 0;
        double acessibilidade = 0;
        double iluminacao = 0;
        double arborizacao = 0;
        double travessias = 0;
        double mobiliario = 0;
        List<HistoricoTrechoDto.Ponto> pontos = new ArrayList<>();
        for (int i = 0; i < avaliacoes.size(); i++) {
            Avaliacao a = avaliacoes.get(i);
            calcada += a.getNotaCalcada();
            acessibilidade += a.getNotaAcessibilidade();
            iluminacao += a.getNotaIluminacao();
            arborizacao += a.getNotaArborizacao();
            travessias += a.getNotaTravessias();
            mobiliario += a.getNotaMobiliario();
            int n = i + 1;
            pontos.add(new HistoricoTrechoDto.Ponto(a.getCriadoEm(),
                    CalculadoraIndice.indice(calcada / n, acessibilidade / n, iluminacao / n,
                            arborizacao / n, travessias / n, mobiliario / n),
                    n));
        }
        List<HistoricoTrechoDto.Ponto> recentes = pontos.size() > MAXIMO_DE_PONTOS
                ? pontos.subList(pontos.size() - MAXIMO_DE_PONTOS, pontos.size())
                : pontos;
        return new HistoricoTrechoDto(trecho.getId(), trecho.getNome(), List.copyOf(recentes));
    }

    private static BigDecimal media(List<Trecho> avaliados) {
        if (avaliados.isEmpty()) {
            return null;
        }
        BigDecimal soma = avaliados.stream().map(Trecho::getIndiceAtual).reduce(BigDecimal.ZERO, BigDecimal::add);
        return soma.divide(BigDecimal.valueOf(avaliados.size()), 2, RoundingMode.HALF_UP);
    }

    private static Distribuicao distribuicao(List<Trecho> trechos) {
        long bom = 0;
        long medio = 0;
        long ruim = 0;
        long sem = 0;
        for (Trecho trecho : trechos) {
            Classificacao faixa = Classificacao.de(trecho.getIndiceAtual());
            if (faixa == null) {
                sem++;
            } else if (faixa == Classificacao.BOM) {
                bom++;
            } else if (faixa == Classificacao.MEDIO) {
                medio++;
            } else {
                ruim++;
            }
        }
        return new Distribuicao(bom, medio, ruim, sem);
    }

    private List<MediaDimensao> mediasPorDimensao(UUID regiaoId) {
        MediasPorDimensao medias = avaliacaoRepository.mediasGerais(regiaoId);
        List<MediaDimensao> resultado = new ArrayList<>();
        for (Dimensao dimensao : Dimensao.values()) {
            Double valor = medias == null ? null : dimensao.mediaDe(medias);
            BigDecimal media = valor == null ? null : BigDecimal.valueOf(valor).setScale(2, RoundingMode.HALF_UP);
            resultado.add(new MediaDimensao(dimensao.name(), media, Classificacao.de(media)));
        }
        return resultado;
    }

    private static List<IndicadorRegiao> regioes(List<Trecho> trechos) {
        // Trechos sem região (permitido desde a V15) formam um grupo próprio, de id nulo.
        Map<UUID, List<Trecho>> porRegiao = new LinkedHashMap<>();
        for (Trecho trecho : trechos) {
            UUID regiaoId = trecho.getRegiao() != null ? trecho.getRegiao().getId() : null;
            porRegiao.computeIfAbsent(regiaoId, id -> new ArrayList<>()).add(trecho);
        }
        List<IndicadorRegiao> resultado = new ArrayList<>();
        for (List<Trecho> doGrupo : porRegiao.values()) {
            Regiao regiao = doGrupo.get(0).getRegiao();
            List<Trecho> avaliados = doGrupo.stream().filter(t -> t.getIndiceAtual() != null).toList();
            BigDecimal indice = media(avaliados);
            resultado.add(new IndicadorRegiao(regiao != null ? regiao.getId() : null,
                    regiao != null ? regiao.getNome() : NOME_SEM_REGIAO, doGrupo.size(), avaliados.size(),
                    indice, Classificacao.de(indice)));
        }
        // Piores primeiro; regiões sem nenhuma avaliação vão para o fim.
        resultado.sort(Comparator
                .comparing(IndicadorRegiao::indiceMedio, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(IndicadorRegiao::nome));
        return resultado;
    }
}
