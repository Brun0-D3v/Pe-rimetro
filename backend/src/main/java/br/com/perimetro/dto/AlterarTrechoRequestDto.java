package br.com.perimetro.dto;

import br.com.perimetro.entity.AtivoInativo;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Alteração feita pela moderação. Campo nulo = não muda. */
public record AlterarTrechoRequestDto(
        @Size(max = 150, message = "deve ter no máximo 150 caracteres")
        @Pattern(regexp = "(?s).*\\S.*", message = "não pode ficar em branco")
        String nome,
        AtivoInativo status) {
}
