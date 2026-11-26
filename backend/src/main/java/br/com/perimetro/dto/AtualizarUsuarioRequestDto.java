package br.com.perimetro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AtualizarUsuarioRequestDto {

    @NotBlank(message = "é obrigatório")
    @Size(min = 2, max = 120, message = "deve ter entre 2 e 120 caracteres")
    private final String nome;

    @Size(max = 120, message = "deve ter no máximo 120 caracteres")
    private final String regiaoAtuacao;

    public AtualizarUsuarioRequestDto(String nome, String regiaoAtuacao) {
        this.nome = nome;
        this.regiaoAtuacao = regiaoAtuacao;
    }

    public String getRegiaoAtuacao() {
        return regiaoAtuacao;
    }

    public String getNome() {
        return nome;
    }
}
