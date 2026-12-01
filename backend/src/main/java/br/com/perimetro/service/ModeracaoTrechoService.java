package br.com.perimetro.service;

import br.com.perimetro.dto.AlterarTrechoRequestDto;
import br.com.perimetro.dto.PaginaDto;
import br.com.perimetro.dto.TrechoModeracaoDto;
import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.entity.Trecho;
import br.com.perimetro.entity.Usuario;
import br.com.perimetro.exception.TrechoNaoEncontradoException;
import br.com.perimetro.repository.TrechoRepository;
import br.com.perimetro.repository.UsuarioRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/** Moderação de trechos pelo administrador (ADR-019): listar, inativar/reativar e renomear. */
@Service
public class ModeracaoTrechoService {

    static final int TAMANHO_MAXIMO_PAGINA = 50;

    private final TrechoRepository trechoRepository;
    private final UsuarioRepository usuarioRepository;

    public ModeracaoTrechoService(TrechoRepository trechoRepository, UsuarioRepository usuarioRepository) {
        this.trechoRepository = trechoRepository;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional(readOnly = true)
    public PaginaDto<TrechoModeracaoDto> listar(AtivoInativo status, int pagina, int tamanho) {
        Page<Trecho> pag = trechoRepository.buscarParaModeracao(status, PageRequest.of(
                Math.max(pagina, 0),
                Math.min(Math.max(tamanho, 1), TAMANHO_MAXIMO_PAGINA)));
        Set<UUID> autores = pag.getContent().stream()
                .map(Trecho::getCriadoPorId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<UUID, String> nomes = new HashMap<>();
        for (Usuario usuario : usuarioRepository.findAllById(autores)) {
            nomes.put(usuario.getId(), usuario.getNome());
        }
        return PaginaDto.de(pag, trecho -> TrechoModeracaoDto.de(trecho, nomes.get(trecho.getCriadoPorId())));
    }

    @Transactional
    public TrechoModeracaoDto moderar(UUID id, AlterarTrechoRequestDto dto) {
        // Trava a linha: uma avaliação simultânea confere o status com o trecho travado.
        Trecho trecho = trechoRepository.buscarParaAtualizacao(id)
                .orElseThrow(() -> new TrechoNaoEncontradoException("Trecho não encontrado: " + id));
        if (dto.nome() != null) {
            trecho.setNome(dto.nome().trim());
        }
        if (dto.status() != null) {
            trecho.setStatus(dto.status());
        }
        String autorNome = trecho.getCriadoPorId() == null
                ? null
                : usuarioRepository.findById(trecho.getCriadoPorId()).map(Usuario::getNome).orElse(null);
        return TrechoModeracaoDto.de(trecho, autorNome);
    }
}
