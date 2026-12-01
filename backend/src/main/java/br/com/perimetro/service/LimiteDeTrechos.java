package br.com.perimetro.service;

import br.com.perimetro.entity.Perfil;
import br.com.perimetro.exception.LimiteTrechosException;
import br.com.perimetro.repository.TrechoRepository;
import br.com.perimetro.repository.UsuarioRepository;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * Limite de criação de trechos por pessoa (ADR-019): no máximo 10 nas últimas 24 horas,
 * contados no banco. O administrador não tem limite. Dois envios exatamente simultâneos
 * podem passar de 10 por um; risco aceito (não há trava na linha do usuário).
 */
@Component
public class LimiteDeTrechos {

    static final int MAXIMO_POR_JANELA = 10;
    static final Duration JANELA = Duration.ofHours(24);

    private final TrechoRepository trechoRepository;
    private final UsuarioRepository usuarioRepository;

    public LimiteDeTrechos(TrechoRepository trechoRepository, UsuarioRepository usuarioRepository) {
        this.trechoRepository = trechoRepository;
        this.usuarioRepository = usuarioRepository;
    }

    public void exigirDentroDoLimite(UUID usuarioId) {
        boolean administrador = usuarioRepository.findById(usuarioId)
                .map(usuario -> usuario.getPerfil() == Perfil.ADMINISTRADOR)
                .orElse(false);
        if (administrador) {
            return;
        }
        long recentes = trechoRepository.countByCriadoPorIdAndCriadoEmAfter(usuarioId, Instant.now().minus(JANELA));
        if (recentes >= MAXIMO_POR_JANELA) {
            throw new LimiteTrechosException("Você atingiu o limite de " + MAXIMO_POR_JANELA
                    + " trechos criados em 24 horas. Tente novamente mais tarde.");
        }
    }
}
