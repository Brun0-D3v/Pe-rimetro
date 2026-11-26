package br.com.perimetro.service;

import br.com.perimetro.exception.ArquivoInvalidoException;
import br.com.perimetro.exception.ArquivoMuitoGrandeException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.UUID;

/** Imagem enviada e já validada: não vazia, até 5 MB e JPEG/PNG/WebP pela assinatura dos bytes. */
public record ImagemRecebida(byte[] bytes, TipoImagem tipo) {

    public static final long TAMANHO_MAXIMO_BYTES = 5L * 1024 * 1024;

    public static ImagemRecebida validar(MultipartFile arquivo) {
        if (arquivo.isEmpty()) {
            throw new ArquivoInvalidoException("O arquivo da foto está vazio");
        }
        if (arquivo.getSize() > TAMANHO_MAXIMO_BYTES) {
            throw new ArquivoMuitoGrandeException("A foto deve ter no máximo 5 MB");
        }
        byte[] bytes;
        try {
            bytes = arquivo.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        TipoImagem tipo = TipoImagem.detectar(bytes)
                .orElseThrow(() -> new ArquivoInvalidoException("Envie uma imagem JPEG, PNG ou WebP"));
        return new ImagemRecebida(bytes, tipo);
    }

    /** Nome gravado no disco: nunca vem do nome enviado pelo usuário. */
    public String novoNomeDeArquivo() {
        return UUID.randomUUID() + "." + tipo.extensao();
    }
}
