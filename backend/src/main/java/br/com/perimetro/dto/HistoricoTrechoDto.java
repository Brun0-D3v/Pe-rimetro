package br.com.perimetro.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record HistoricoTrechoDto(UUID trechoId, String trechoNome, List<Ponto> pontos) {

    /** Índice acumulado depois desta avaliação, na ordem em que cada usuário avaliou pela primeira vez. */
    public record Ponto(Instant criadoEm, BigDecimal indice, int totalAvaliacoes) {
    }
}
