package br.com.perimetro.service;

import br.com.perimetro.dto.IndicadoresDto;
import br.com.perimetro.dto.IndicadoresDto.Distribuicao;
import br.com.perimetro.dto.IndicadoresDto.IndicadorRegiao;
import br.com.perimetro.dto.IndicadoresDto.MediaDimensao;
import br.com.perimetro.dto.IndicadoresDto.OcorrenciasPorCategoria;
import br.com.perimetro.entity.Classificacao;
import br.com.perimetro.entity.Regiao;
import br.com.perimetro.entity.Trecho;
import br.com.perimetro.repository.AvaliacaoRepository;
import br.com.perimetro.repository.AvaliacaoRepository.MediasPorDimensao;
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
        Map<UUID, List<Trecho>> porRegiao = new LinkedHashMap<>();
        for (Trecho trecho : trechos) {
            porRegiao.computeIfAbsent(trecho.getRegiao().getId(), id -> new ArrayList<>()).add(trecho);
        }
        List<IndicadorRegiao> resultado = new ArrayList<>();
        for (List<Trecho> doGrupo : porRegiao.values()) {
            Regiao regiao = doGrupo.get(0).getRegiao();
            List<Trecho> avaliados = doGrupo.stream().filter(t -> t.getIndiceAtual() != null).toList();
            BigDecimal indice = media(avaliados);
            resultado.add(new IndicadorRegiao(regiao.getId(), regiao.getNome(), doGrupo.size(), avaliados.size(),
                    indice, Classificacao.de(indice)));
        }
        // Piores primeiro; regiões sem nenhuma avaliação vão para o fim.
        resultado.sort(Comparator
                .comparing(IndicadorRegiao::indiceMedio, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(IndicadorRegiao::nome));
        return resultado;
    }
}
