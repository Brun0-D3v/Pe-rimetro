package br.com.perimetro.dto;

import jakarta.validation.constraints.NotBlank;

public record ExcluirContaRequestDto(@NotBlank(message = "é obrigatória") String senha) {
}
