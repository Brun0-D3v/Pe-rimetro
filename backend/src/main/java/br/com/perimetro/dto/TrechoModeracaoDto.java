package br.com.perimetro.dto;

import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.entity.Trecho;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Trecho como visto na moderação. O autor aparece só pelo nome (nulo se anônimo ou conta excluída). */
public record TrechoModeracaoDto(
        UUID id,
        String nome,
        String regiaoNome,
        AtivoInativo status,
        BigDecimal indiceAtual,
        int totalAvaliacoes,
        Instant criadoEm,
        String autorNome) {

    public static TrechoModeracaoDto de(Trecho trecho, String autorNome) {
        return new TrechoModeracaoDto(
                trecho.getId(),
                trecho.getNome(),
                trecho.getRegiao() != null ? trecho.getRegiao().getNome() : null,
                trecho.getStatus(),
                trecho.getIndiceAtual(),
                trecho.getTotalAvaliacoes(),
                trecho.getCriadoEm(),
                autorNome);
    }
}
