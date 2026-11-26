package br.com.perimetro.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class LoginRequestDto {

    @NotBlank(message = "é obrigatório")
    @Size(max = 254, message = "deve ter no máximo 254 caracteres")
    private final String email;

    @NotBlank(message = "é obrigatória")
    private final String senha;

    public LoginRequestDto(String email, String senha) {
        this.email = email;
        this.senha = senha;
    }

    public String getEmail() {
        return email;
    }

    public String getSenha() {
        return senha;
    }
}
