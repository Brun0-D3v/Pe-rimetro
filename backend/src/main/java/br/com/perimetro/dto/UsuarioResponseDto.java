package br.com.perimetro.dto;

import br.com.perimetro.entity.Perfil;
import br.com.perimetro.entity.Usuario;

import java.util.UUID;

public class UsuarioResponseDto {

    private final UUID id;
    private final String nome;
    private final String email;
    private final Perfil perfil;
    private final String regiaoAtuacao;
    // Muda a cada foto nova; o frontend usa como ?v= para não mostrar a foto antiga do cache. Nulo = sem foto.
    private final String fotoVersao;

    public UsuarioResponseDto(UUID id, String nome, String email, Perfil perfil, String regiaoAtuacao,
                              String fotoVersao) {
        this.id = id;
        this.nome = nome;
        this.email = email;
        this.perfil = perfil;
        this.regiaoAtuacao = regiaoAtuacao;
        this.fotoVersao = fotoVersao;
    }

    public static UsuarioResponseDto de(Usuario usuario) {
        return new UsuarioResponseDto(usuario.getId(), usuario.getNome(), usuario.getEmail(), usuario.getPerfil(),
                usuario.getRegiaoAtuacao(), versaoDaFoto(usuario.getFotoArquivo()));
    }

    private static String versaoDaFoto(String arquivo) {
        if (arquivo == null) {
            return null;
        }
        int ponto = arquivo.lastIndexOf('.');
        return ponto < 0 ? arquivo : arquivo.substring(0, ponto);
    }

    public UUID getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public String getEmail() {
        return email;
    }

    public Perfil getPerfil() {
        return perfil;
    }

    public String getRegiaoAtuacao() {
        return regiaoAtuacao;
    }

    public String getFotoVersao() {
        return fotoVersao;
    }
}
