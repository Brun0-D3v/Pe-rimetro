package br.com.perimetro.exception;

/** Usuário atingiu o limite de trechos criados na janela de 24 horas. Responde 429. */
public class LimiteTrechosException extends RuntimeException {

    public LimiteTrechosException(String mensagem) {
        super(mensagem);
    }
}
