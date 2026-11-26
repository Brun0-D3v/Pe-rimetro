package br.com.perimetro.exception;

/** Login bloqueado temporariamente por excesso de falhas. Responde 429 com Retry-After. */
public class MuitasTentativasException extends RuntimeException {

    private final long segundos;

    public MuitasTentativasException(long segundos) {
        super(montarMensagem(segundos));
        this.segundos = segundos;
    }

    public long getSegundos() {
        return segundos;
    }

    private static String montarMensagem(long segundos) {
        long minutos = Math.max(1, (long) Math.ceil(segundos / 60.0));
        String unidade = minutos == 1 ? "minuto" : "minutos";
        return "Muitas tentativas de login. Tente novamente em " + minutos + " " + unidade + ".";
    }
}
