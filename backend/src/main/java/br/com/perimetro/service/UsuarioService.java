package br.com.perimetro.service;

import br.com.perimetro.dto.AlterarSenhaRequestDto;
import br.com.perimetro.dto.AtualizarUsuarioRequestDto;
import br.com.perimetro.dto.ExcluirContaRequestDto;
import br.com.perimetro.dto.MinhaAvaliacaoDto;
import br.com.perimetro.dto.OcorrenciaResponseDto;
import br.com.perimetro.dto.PaginaDto;
import br.com.perimetro.dto.ResumoAtividadeDto;
import br.com.perimetro.dto.UsuarioResponseDto;
import br.com.perimetro.entity.Perfil;
import br.com.perimetro.entity.StatusOcorrencia;
import br.com.perimetro.entity.Usuario;
import br.com.perimetro.exception.AvaliacaoNaoEncontradaException;
import br.com.perimetro.exception.SenhaInvalidaException;
import br.com.perimetro.exception.SessaoInvalidaException;
import br.com.perimetro.exception.UltimoAdministradorException;
import br.com.perimetro.repository.AvaliacaoRepository;
import br.com.perimetro.repository.OcorrenciaRepository;
import br.com.perimetro.repository.UsuarioRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class UsuarioService {

    static final int TAMANHO_MAXIMO_PAGINA = 50;

    private final UsuarioRepository usuarioRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final OcorrenciaRepository ocorrenciaRepository;
    private final OcorrenciaService ocorrenciaService;

    private final PasswordEncoder passwordEncoder;
    private final FotoPerfilService fotoPerfilService;

    public UsuarioService(UsuarioRepository usuarioRepository, AvaliacaoRepository avaliacaoRepository,
                          OcorrenciaRepository ocorrenciaRepository, OcorrenciaService ocorrenciaService,
                          PasswordEncoder passwordEncoder, FotoPerfilService fotoPerfilService) {
        this.usuarioRepository = usuarioRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.ocorrenciaRepository = ocorrenciaRepository;
        this.ocorrenciaService = ocorrenciaService;
        this.passwordEncoder = passwordEncoder;
        this.fotoPerfilService = fotoPerfilService;
    }

    /**
     * Exclui a conta (D12): as contribuições ficam sem autor pelas FKs ON DELETE SET NULL, o índice dos
     * trechos não muda e a foto de perfil é apagada depois do commit. O último administrador não sai.
     */
    @Transactional
    public void excluir(UUID id, ExcluirContaRequestDto dto) {
        Usuario usuario = carregar(id);
        if (!passwordEncoder.matches(dto.senha(), usuario.getSenhaHash())) {
            throw new SenhaInvalidaException("Senha incorreta");
        }
        if (usuario.getPerfil() == Perfil.ADMINISTRADOR
                && usuarioRepository.countByPerfil(Perfil.ADMINISTRADOR) <= 1) {
            throw new UltimoAdministradorException("O único administrador não pode excluir a própria conta");
        }
        fotoPerfilService.descartarArquivoDe(usuario);
        usuarioRepository.delete(usuario);
    }

    /**
     * Troca a senha exigindo a atual. Tokens já emitidos continuam valendo até expirar (decisão D11 do
     * plano da Sprint 04): invalidar na hora exigiria consultar o banco a cada requisição.
     */
    @Transactional
    public void alterarSenha(UUID id, AlterarSenhaRequestDto dto) {
        Usuario usuario = carregar(id);
        if (!passwordEncoder.matches(dto.getSenhaAtual(), usuario.getSenhaHash())) {
            throw new SenhaInvalidaException("Senha atual incorreta");
        }
        if (dto.getNovaSenha().equals(dto.getSenhaAtual())) {
            throw new SenhaInvalidaException("A nova senha deve ser diferente da atual");
        }
        usuario.alterarSenhaHash(passwordEncoder.encode(dto.getNovaSenha()));
        usuarioRepository.save(usuario);
    }

    @Transactional(readOnly = true)
    public UsuarioResponseDto buscar(UUID id) {
        return UsuarioResponseDto.de(carregar(id));
    }

    /** Nome e região de atuação; e-mail e perfil nunca vêm do corpo da requisição. */
    @Transactional
    public UsuarioResponseDto atualizar(UUID id, AtualizarUsuarioRequestDto dto) {
        Usuario usuario = carregar(id);
        usuario.setNome(dto.getNome().trim());
        usuario.setRegiaoAtuacao(textoOuNulo(dto.getRegiaoAtuacao()));
        return UsuarioResponseDto.de(usuarioRepository.save(usuario));
    }

    private static String textoOuNulo(String texto) {
        if (texto == null) {
            return null;
        }
        String limpo = texto.trim();
        return limpo.isEmpty() ? null : limpo;
    }

    /** Histórico das avaliações do próprio usuário, mais recentes primeiro. */
    @Transactional(readOnly = true)
    public PaginaDto<MinhaAvaliacaoDto> minhasAvaliacoes(UUID usuarioId, int pagina, int tamanho) {
        PageRequest pedido = PageRequest.of(
                Math.max(pagina, 0),
                Math.min(Math.max(tamanho, 1), TAMANHO_MAXIMO_PAGINA),
                Sort.by(Sort.Direction.DESC, "criadoEm").and(Sort.by(Sort.Direction.DESC, "id")));
        return PaginaDto.de(avaliacaoRepository.findByUsuarioId(usuarioId, pedido), MinhaAvaliacaoDto::new);
    }

    @Transactional(readOnly = true)
    public MinhaAvaliacaoDto minhaAvaliacaoDoTrecho(UUID usuarioId, UUID trechoId) {
        return avaliacaoRepository.findByTrechoIdAndUsuarioId(trechoId, usuarioId)
                .map(MinhaAvaliacaoDto::new)
                .orElseThrow(() -> new AvaliacaoNaoEncontradaException("Você ainda não avaliou este trecho"));
    }

    @Transactional(readOnly = true)
    public ResumoAtividadeDto resumo(UUID usuarioId) {
        return new ResumoAtividadeDto(avaliacaoRepository.countByUsuarioId(usuarioId),
                ocorrenciaRepository.countByUsuarioId(usuarioId));
    }

    /** Ocorrências do próprio usuário (visíveis e ocultas), mais recentes primeiro; limite de 50 por página. */
    @Transactional(readOnly = true)
    public PaginaDto<OcorrenciaResponseDto> minhasOcorrencias(UUID usuarioId, StatusOcorrencia status,
                                                              int pagina, int tamanho) {
        return ocorrenciaService.minhas(usuarioId, status, pagina, Math.min(tamanho, TAMANHO_MAXIMO_PAGINA));
    }

    private Usuario carregar(UUID id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new SessaoInvalidaException("Sessão inválida: usuário não existe mais"));
    }
}
