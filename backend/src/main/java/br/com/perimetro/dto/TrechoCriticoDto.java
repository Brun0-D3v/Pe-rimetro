package br.com.perimetro.dto;

import br.com.perimetro.entity.Classificacao;

import java.math.BigDecimal;
import java.util.UUID;

/** `valor` é o índice do trecho ou, se uma dimensão foi pedida, a média das notas dessa dimensão. */
public record TrechoCriticoDto(UUID trechoId, String nome, String regiaoNome, BigDecimal valor,
                               Classificacao classificacao, long totalAvaliacoes) {
}
