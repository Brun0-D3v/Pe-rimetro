package br.com.perimetro.service;

import br.com.perimetro.exception.MuitasTentativasException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

/**
 * Limita tentativas de login: 5 por e-mail e 20 por IP a cada 15 minutos. Fica em memória (uma
 * instância só) e zera ao reiniciar o servidor. Todo o estado é protegido por um único lock.
 */
@Component
public class LimitadorDeLogin {

    static final int MAXIMO_POR_EMAIL = 5;
    static final int MAXIMO_POR_IP = 20;
    static final Duration JANELA = Duration.ofMinutes(15);
    private static final int LIMITE_DE_CHAVES = 10_000;

    private final Clock relogio;
    private final Map<String, Deque<Instant>> falhas = new HashMap<>();

    @Autowired
    public LimitadorDeLogin() {
        this(Clock.systemUTC());
    }

    LimitadorDeLogin(Clock relogio) {
        this.relogio = relogio;
    }

    /**
     * Verifica o limite e já reserva a tentativa, tudo sob o mesmo lock, para que requisições
     * simultâneas não passem todas antes de a primeira falha ser registrada. Devolve o instante
     * da reserva, usado depois para desfazê-la ou liberá-la.
     */
    public synchronized Instant tentar(String email, String ip) {
        Instant agora = relogio.instant();
        if (falhas.size() > LIMITE_DE_CHAVES) {
            descartarChavesVencidas(agora);
        }
        Deque<Instant> filaEmail = falhas.computeIfAbsent(chaveEmail(email), k -> new ArrayDeque<>());
        Deque<Instant> filaIp = falhas.computeIfAbsent(chaveIp(ip), k -> new ArrayDeque<>());
        descartarVencidas(filaEmail, agora);
        descartarVencidas(filaIp, agora);
        long espera = Math.max(
                esperaEmSegundos(filaEmail, MAXIMO_POR_EMAIL, agora),
                esperaEmSegundos(filaIp, MAXIMO_POR_IP, agora));
        if (espera > 0) {
            removerSeVazia(chaveEmail(email), filaEmail);
            removerSeVazia(chaveIp(ip), filaIp);
            throw new MuitasTentativasException(espera);
        }
        filaEmail.addLast(agora);
        filaIp.addLast(agora);
        return agora;
    }

    /** Login com sucesso: zera o e-mail e não conta a tentativa contra o IP. */
    public synchronized void registrarSucesso(String email, String ip, Instant reserva) {
        falhas.remove(chaveEmail(email));
        desfazerReserva(chaveIp(ip), reserva);
    }

    /** Falha que não é de credenciais (erro interno, por exemplo): a tentativa não conta. */
    public synchronized void desfazer(String email, String ip, Instant reserva) {
        desfazerReserva(chaveEmail(email), reserva);
        desfazerReserva(chaveIp(ip), reserva);
    }

    /** Usado pelos testes de integração para isolar um teste do outro. */
    public synchronized void reiniciar() {
        falhas.clear();
    }

    private static String chaveEmail(String email) {
        return "email:" + email;
    }

    private static String chaveIp(String ip) {
        return "ip:" + ip;
    }

    private void desfazerReserva(String chave, Instant reserva) {
        Deque<Instant> fila = falhas.get(chave);
        if (fila != null) {
            fila.removeLastOccurrence(reserva);
            removerSeVazia(chave, fila);
        }
    }

    private void removerSeVazia(String chave, Deque<Instant> fila) {
        if (fila.isEmpty()) {
            falhas.remove(chave, fila);
        }
    }

    private long esperaEmSegundos(Deque<Instant> fila, int maximo, Instant agora) {
        if (fila.size() < maximo) {
            return 0;
        }
        Instant libera = fila.peekFirst().plus(JANELA);
        return Math.max(1, Duration.between(agora, libera).toSeconds());
    }

    private void descartarVencidas(Deque<Instant> fila, Instant agora) {
        while (!fila.isEmpty() && !fila.peekFirst().plus(JANELA).isAfter(agora)) {
            fila.pollFirst();
        }
    }

    private void descartarChavesVencidas(Instant agora) {
        falhas.entrySet().removeIf(entrada -> {
            descartarVencidas(entrada.getValue(), agora);
            return entrada.getValue().isEmpty();
        });
    }
}
