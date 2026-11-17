package br.com.perimetro.dto;

import br.com.perimetro.entity.Classificacao;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record IndicadoresDto(
        long totalTrechos,
        long trechosAvaliados,
        long totalAvaliacoes,
        BigDecimal indiceMedio,
        Classificacao classificacaoMedia,
        Distribuicao distribuicao,
        List<MediaDimensao> mediasPorDimensao,
        long totalOcorrencias,
        List<OcorrenciasPorCategoria> ocorrenciasPorCategoria,
        List<IndicadorRegiao> regioes) {

    public record Distribuicao(long bom, long medio, long ruim, long semAvaliacao) {
    }

    public record MediaDimensao(String dimensao, BigDecimal media, Classificacao classificacao) {
    }

    public record OcorrenciasPorCategoria(UUID categoriaId, String nome, long total) {
    }

    public record IndicadorRegiao(UUID regiaoId, String nome, long totalTrechos, long trechosAvaliados,
                                  BigDecimal indiceMedio, Classificacao classificacao) {
    }
}
