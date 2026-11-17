package br.com.perimetro.service;

import br.com.perimetro.exception.MuitasTentativasException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limita falhas de login: 5 por e-mail e 20 por IP a cada 15 minutos. Fica em memória (uma
 * instância só) e zera ao reiniciar o servidor.
 */
@Component
public class LimitadorDeLogin {

    static final int MAXIMO_POR_EMAIL = 5;
    static final int MAXIMO_POR_IP = 20;
    static final Duration JANELA = Duration.ofMinutes(15);
    private static final int LIMITE_DE_CHAVES = 10_000;

    private final Clock relogio;
    private final Map<String, Deque<Instant>> falhas = new ConcurrentHashMap<>();

    @Autowired
    public LimitadorDeLogin() {
        this(Clock.systemUTC());
    }

    LimitadorDeLogin(Clock relogio) {
        this.relogio = relogio;
    }

    public void verificar(String email, String ip) {
        long espera = Math.max(
                esperaEmSegundos("email:" + email, MAXIMO_POR_EMAIL),
                esperaEmSegundos("ip:" + ip, MAXIMO_POR_IP));
        if (espera > 0) {
            throw new MuitasTentativasException(espera);
        }
    }

    public void registrarFalha(String email, String ip) {
        if (falhas.size() > LIMITE_DE_CHAVES) {
            descartarChavesVencidas();
        }
        Instant agora = relogio.instant();
        adicionar("email:" + email, agora);
        adicionar("ip:" + ip, agora);
    }

    public void registrarSucesso(String email) {
        falhas.remove("email:" + email);
    }

    /** Usado pelos testes de integração para isolar um teste do outro. */
    public void reiniciar() {
        falhas.clear();
    }

    private void adicionar(String chave, Instant agora) {
        Deque<Instant> fila = falhas.computeIfAbsent(chave, k -> new ArrayDeque<>());
        synchronized (fila) {
            fila.addLast(agora);
        }
    }

    private long esperaEmSegundos(String chave, int maximo) {
        Deque<Instant> fila = falhas.get(chave);
        if (fila == null) {
            return 0;
        }
        Instant agora = relogio.instant();
        synchronized (fila) {
            descartarVencidas(fila, agora);
            if (fila.size() < maximo) {
                return 0;
            }
            Instant libera = fila.peekFirst().plus(JANELA);
            return Math.max(1, Duration.between(agora, libera).toSeconds());
        }
    }

    private void descartarVencidas(Deque<Instant> fila, Instant agora) {
        while (!fila.isEmpty() && !fila.peekFirst().plus(JANELA).isAfter(agora)) {
            fila.pollFirst();
        }
    }

    private void descartarChavesVencidas() {
        Instant agora = relogio.instant();
        falhas.entrySet().removeIf(entrada -> {
            synchronized (entrada.getValue()) {
                descartarVencidas(entrada.getValue(), agora);
                return entrada.getValue().isEmpty();
            }
        });
    }
}
