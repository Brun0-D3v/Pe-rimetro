package br.com.perimetro.exception;

import br.com.perimetro.dto.ErroResponseDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOGGER = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(RegiaoNaoEncontradaException.class)
    public ResponseEntity<ErroResponseDto> tratarRegiaoNaoEncontrada(RegiaoNaoEncontradaException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(corpo);
    }

    @ExceptionHandler(TrechoNaoEncontradoException.class)
    public ResponseEntity<ErroResponseDto> tratarTrechoNaoEncontrado(TrechoNaoEncontradoException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(corpo);
    }

    @ExceptionHandler(TrechoInativoException.class)
    public ResponseEntity<ErroResponseDto> tratarTrechoInativo(TrechoInativoException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(corpo);
    }

    @ExceptionHandler(CategoriaNaoEncontradaException.class)
    public ResponseEntity<ErroResponseDto> tratarCategoriaNaoEncontrada(CategoriaNaoEncontradaException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(corpo);
    }

    @ExceptionHandler(OcorrenciaNaoEncontradaException.class)
    public ResponseEntity<ErroResponseDto> tratarOcorrenciaNaoEncontrada(OcorrenciaNaoEncontradaException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(corpo);
    }

    @ExceptionHandler(AcessoNegadoException.class)
    public ResponseEntity<ErroResponseDto> tratarAcessoNegado(AcessoNegadoException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(corpo);
    }

    @ExceptionHandler(OcorrenciaNaoEditavelException.class)
    public ResponseEntity<ErroResponseDto> tratarOcorrenciaNaoEditavel(OcorrenciaNaoEditavelException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(corpo);
    }

    @ExceptionHandler(ArquivoInvalidoException.class)
    public ResponseEntity<ErroResponseDto> tratarArquivoInvalido(ArquivoInvalidoException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(corpo);
    }

    @ExceptionHandler(LimiteFotosException.class)
    public ResponseEntity<ErroResponseDto> tratarLimiteFotos(LimiteFotosException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(corpo);
    }

    @ExceptionHandler(FotoNaoEncontradaException.class)
    public ResponseEntity<ErroResponseDto> tratarFotoNaoEncontrada(FotoNaoEncontradaException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(corpo);
    }

    @ExceptionHandler({ArquivoMuitoGrandeException.class, MaxUploadSizeExceededException.class})
    public ResponseEntity<ErroResponseDto> tratarArquivoGrandeDemais(Exception excecao) {
        ErroResponseDto corpo = new ErroResponseDto("A foto deve ter no máximo 5 MB", LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE).body(corpo);
    }

    @ExceptionHandler(EmailJaCadastradoException.class)
    public ResponseEntity<ErroResponseDto> tratarEmailJaCadastrado(EmailJaCadastradoException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(corpo);
    }

    @ExceptionHandler(CredenciaisInvalidasException.class)
    public ResponseEntity<ErroResponseDto> tratarCredenciaisInvalidas(CredenciaisInvalidasException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(corpo);
    }

    @ExceptionHandler(SenhaInvalidaException.class)
    public ResponseEntity<ErroResponseDto> tratarSenhaInvalida(SenhaInvalidaException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(corpo);
    }

    @ExceptionHandler(SessaoInvalidaException.class)
    public ResponseEntity<ErroResponseDto> tratarSessaoInvalida(SessaoInvalidaException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(corpo);
    }

    @ExceptionHandler(UltimoAdministradorException.class)
    public ResponseEntity<ErroResponseDto> tratarUltimoAdministrador(UltimoAdministradorException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(corpo);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErroResponseDto> tratarValidacaoInvalida(MethodArgumentNotValidException excecao) {
        String mensagem = excecao.getBindingResult().getFieldErrors().stream()
                .map(erro -> erro.getField() + ": " + erro.getDefaultMessage())
                .collect(Collectors.joining("; "));
        ErroResponseDto corpo = new ErroResponseDto(mensagem, LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(corpo);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErroResponseDto> tratarCorpoInvalido(HttpMessageNotReadableException excecao) {
        ErroResponseDto corpo = new ErroResponseDto("Corpo da requisição inválido", LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(corpo);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErroResponseDto> tratarConflitoDeIntegridade(DataIntegrityViolationException excecao) {
        ErroResponseDto corpo = new ErroResponseDto("Operação viola uma restrição de integridade dos dados", LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(corpo);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErroResponseDto> tratarTipoDeArgumentoInvalido(MethodArgumentTypeMismatchException excecao) {
        ErroResponseDto corpo = new ErroResponseDto("Parâmetro inválido: " + excecao.getName(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(corpo);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErroResponseDto> tratarRecursoNaoEncontrado(NoResourceFoundException excecao) {
        ErroResponseDto corpo = new ErroResponseDto("Recurso não encontrado", LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(corpo);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ErroResponseDto> tratarMetodoNaoSuportado(HttpRequestMethodNotSupportedException excecao) {
        ErroResponseDto corpo = new ErroResponseDto("Método HTTP não suportado", LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).body(corpo);
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ErroResponseDto> tratarTipoDeMidiaNaoSuportado(HttpMediaTypeNotSupportedException excecao) {
        ErroResponseDto corpo = new ErroResponseDto("Tipo de conteúdo não suportado", LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).body(corpo);
    }

    @ExceptionHandler(AvaliacaoNaoEncontradaException.class)
    public ResponseEntity<ErroResponseDto> tratarAvaliacaoNaoEncontrada(AvaliacaoNaoEncontradaException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(corpo);
    }

    @ExceptionHandler(LimiteTrechosException.class)
    public ResponseEntity<ErroResponseDto> tratarLimiteTrechos(LimiteTrechosException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(corpo);
    }

    @ExceptionHandler(MuitasTentativasException.class)
    public ResponseEntity<ErroResponseDto> tratarMuitasTentativas(MuitasTentativasException excecao) {
        ErroResponseDto corpo = new ErroResponseDto(excecao.getMessage(), LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(excecao.getSegundos()))
                .body(corpo);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErroResponseDto> tratarErroGenerico(Exception excecao) {
        LOGGER.error("Erro interno não tratado", excecao);
        ErroResponseDto corpo = new ErroResponseDto("Erro interno no servidor", LocalDateTime.now());
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(corpo);
    }
}
