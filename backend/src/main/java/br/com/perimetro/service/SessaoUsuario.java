package br.com.perimetro.service;

import br.com.perimetro.exception.SessaoInvalidaException;
import br.com.perimetro.repository.UsuarioRepository;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * O token de uma conta excluída vale até expirar (2 h). Quem grava autor confere se o usuário ainda
 * existe, para responder 401 em vez de deixar vazar um 409 de chave estrangeira.
 */
@Component
public class SessaoUsuario {

    private final UsuarioRepository usuarioRepository;

    public SessaoUsuario(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    public void exigirUsuarioExistente(UUID usuarioId) {
        if (!usuarioRepository.existsById(usuarioId)) {
            throw new SessaoInvalidaException("Sessão inválida: usuário não existe mais");
        }
    }
}
