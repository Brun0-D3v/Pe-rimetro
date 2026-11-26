package br.com.perimetro.service;

import br.com.perimetro.dto.UsuarioResponseDto;
import br.com.perimetro.entity.Usuario;
import br.com.perimetro.exception.FotoNaoEncontradaException;
import br.com.perimetro.exception.SessaoInvalidaException;
import br.com.perimetro.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

/** Foto de perfil: uma por usuário, servida só ao próprio dono (D13). */
@Service
public class FotoPerfilService {

    private static final Logger LOGGER = LoggerFactory.getLogger(FotoPerfilService.class);

    public record FotoPerfil(Resource conteudo, String tipoConteudo) {
    }

    private final UsuarioRepository usuarioRepository;
    private final ArmazenamentoFoto armazenamento;

    public FotoPerfilService(UsuarioRepository usuarioRepository, ArmazenamentoFoto armazenamento) {
        this.usuarioRepository = usuarioRepository;
        this.armazenamento = armazenamento;
    }

    @Transactional
    public UsuarioResponseDto enviar(UUID usuarioId, MultipartFile arquivo) {
        Usuario usuario = buscarUsuario(usuarioId);
        ImagemRecebida imagem = ImagemRecebida.validar(arquivo);
        String novo = imagem.novoNomeDeArquivo();
        String anterior = usuario.getFotoArquivo();
        armazenamento.salvar(novo, imagem.bytes());
        try {
            usuario.definirFotoArquivo(novo);
            usuarioRepository.saveAndFlush(usuario);
        } catch (RuntimeException e) {
            armazenamento.remover(novo);
            throw e;
        }
        if (anterior != null) {
            AposCommit.executar(() -> removerSemFalhar(anterior));
        }
        return UsuarioResponseDto.de(usuario);
    }

    @Transactional(readOnly = true)
    public FotoPerfil carregarFoto(UUID usuarioId) {
        String arquivo = buscarUsuario(usuarioId).getFotoArquivo();
        if (arquivo == null) {
            throw new FotoNaoEncontradaException("Você ainda não tem foto de perfil");
        }
        Resource conteudo = armazenamento.carregar(arquivo);
        if (!conteudo.exists()) {
            throw new FotoNaoEncontradaException("Você ainda não tem foto de perfil");
        }
        String tipo = TipoImagem.daExtensao(arquivo).map(TipoImagem::contentType)
                .orElse("application/octet-stream");
        return new FotoPerfil(conteudo, tipo);
    }

    @Transactional
    public void remover(UUID usuarioId) {
        Usuario usuario = buscarUsuario(usuarioId);
        if (usuario.getFotoArquivo() == null) {
            return;
        }
        descartarArquivoDe(usuario);
        usuario.definirFotoArquivo(null);
        usuarioRepository.save(usuario);
    }

    /** Agenda a remoção do arquivo da foto para depois do commit (também usado ao excluir a conta). */
    public void descartarArquivoDe(Usuario usuario) {
        String arquivo = usuario.getFotoArquivo();
        if (arquivo != null) {
            AposCommit.executar(() -> removerSemFalhar(arquivo));
        }
    }

    private void removerSemFalhar(String nome) {
        try {
            armazenamento.remover(nome);
        } catch (RuntimeException e) {
            LOGGER.warn("Não foi possível apagar o arquivo da foto de perfil {}", nome, e);
        }
    }

    private Usuario buscarUsuario(UUID usuarioId) {
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new SessaoInvalidaException("Sessão inválida: usuário não existe mais"));
    }
}
