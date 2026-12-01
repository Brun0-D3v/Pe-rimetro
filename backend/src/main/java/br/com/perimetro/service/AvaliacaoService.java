package br.com.perimetro.service;

import br.com.perimetro.dto.AvaliacaoRequestDto;
import br.com.perimetro.dto.AvaliacaoResponseDto;
import br.com.perimetro.dto.TrechoResponseDto;
import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.entity.Avaliacao;
import br.com.perimetro.entity.Trecho;
import br.com.perimetro.exception.AvaliacaoNaoEncontradaException;
import br.com.perimetro.exception.TrechoInativoException;
import br.com.perimetro.exception.TrechoNaoEncontradoException;
import br.com.perimetro.repository.AvaliacaoRepository;
import br.com.perimetro.repository.AvaliacaoRepository.MediasPorDimensao;
import br.com.perimetro.repository.TrechoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

@Service
public class AvaliacaoService {

    private final AvaliacaoRepository avaliacaoRepository;
    private final TrechoRepository trechoRepository;
    private final SessaoUsuario sessaoUsuario;

    public AvaliacaoService(AvaliacaoRepository avaliacaoRepository, TrechoRepository trechoRepository,
                            SessaoUsuario sessaoUsuario) {
        this.avaliacaoRepository = avaliacaoRepository;
        this.trechoRepository = trechoRepository;
        this.sessaoUsuario = sessaoUsuario;
    }

    @Transactional
    public AvaliacaoResponseDto criar(UUID trechoId, AvaliacaoRequestDto dto, UUID usuarioId) {
        sessaoUsuario.exigirUsuarioExistente(usuarioId);
        Trecho trecho = trechoRepository.buscarParaAtualizacao(trechoId)
                .orElseThrow(() -> new TrechoNaoEncontradoException("Trecho não encontrado: " + trechoId));
        if (trecho.getStatus() == AtivoInativo.INATIVO) {
            throw new TrechoInativoException("Trecho inativo não pode ser avaliado: " + trechoId);
        }

        Optional<Avaliacao> anterior = avaliacaoRepository.findByTrechoIdAndUsuarioId(trechoId, usuarioId);
        boolean substituida = anterior.isPresent();
        Avaliacao avaliacao;
        if (substituida) {
            avaliacao = anterior.get();
            avaliacao.substituirNotas(
                    dto.getNotaCalcada(),
                    dto.getNotaAcessibilidade(),
                    dto.getNotaIluminacao(),
                    dto.getNotaArborizacao(),
                    dto.getNotaTravessias(),
                    dto.getNotaMobiliario());
        } else {
            Avaliacao nova = new Avaliacao(
                    trecho,
                    dto.getNotaCalcada(),
                    dto.getNotaAcessibilidade(),
                    dto.getNotaIluminacao(),
                    dto.getNotaArborizacao(),
                    dto.getNotaTravessias(),
                    dto.getNotaMobiliario());
            nova.registrarAutor(usuarioId);
            avaliacao = avaliacaoRepository.save(nova);
        }

        recalcularIndice(trechoId, trecho);

        return new AvaliacaoResponseDto(avaliacao, TrechoResponseDto.de(trecho), substituida);
    }

    /**
     * Exclui a avaliação do usuário no trecho e recalcula o índice. Só o dono exclui; avaliações
     * anônimas antigas não têm dono e por isso nunca são encontradas aqui.
     */
    @Transactional
    public TrechoResponseDto excluirMinha(UUID trechoId, UUID usuarioId) {
        sessaoUsuario.exigirUsuarioExistente(usuarioId);
        Trecho trecho = trechoRepository.buscarParaAtualizacao(trechoId)
                .orElseThrow(() -> new TrechoNaoEncontradoException("Trecho não encontrado: " + trechoId));
        Avaliacao avaliacao = avaliacaoRepository.findByTrechoIdAndUsuarioId(trechoId, usuarioId)
                .orElseThrow(() -> new AvaliacaoNaoEncontradaException("Você ainda não avaliou este trecho"));
        avaliacaoRepository.delete(avaliacao);
        avaliacaoRepository.flush();
        recalcularIndice(trechoId, trecho);
        return TrechoResponseDto.de(trecho);
    }

    // Recalcula a partir de todas as avaliações (idempotente). Chamar com o trecho já travado.
    private void recalcularIndice(UUID trechoId, Trecho trecho) {
        int total = (int) avaliacaoRepository.countByTrechoId(trechoId);
        if (total == 0) {
            trecho.registrarIndice(null, 0);
        } else {
            MediasPorDimensao medias = avaliacaoRepository.mediasPorDimensao(trechoId);
            BigDecimal indice = CalculadoraIndice.indice(
                    medias.getCalcada(),
                    medias.getAcessibilidade(),
                    medias.getIluminacao(),
                    medias.getArborizacao(),
                    medias.getTravessias(),
                    medias.getMobiliario());
            trecho.registrarIndice(indice, total);
        }
        trechoRepository.save(trecho);
    }
}
