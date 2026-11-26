package br.com.perimetro.service;

import br.com.perimetro.exception.MuitasTentativasException;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LimitadorDeLoginTest {

    private static final class RelogioAjustavel extends Clock {
        private Instant agora = Instant.parse("2026-11-17T12:00:00Z");

        void avancar(Duration duracao) {
            agora = agora.plus(duracao);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zona) {
            return this;
        }

        @Override
        public Instant instant() {
            return agora;
        }
    }

    private final RelogioAjustavel relogio = new RelogioAjustavel();
    private final LimitadorDeLogin limitador = new LimitadorDeLogin(relogio);

    private void falhar(int vezes, String email, String ip) {
        for (int i = 0; i < vezes; i++) {
            limitador.tentar(email, ip);
        }
    }

    @Test
    void quatroFalhasDoMesmoEmailAindaNaoBloqueiam() {
        falhar(4, "ana@teste.com", "10.0.0.1");

        assertThatCode(() -> limitador.tentar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    @Test
    void cincoFalhasDoMesmoEmailBloqueiamPorQuinzeMinutos() {
        falhar(5, "ana@teste.com", "10.0.0.1");

        assertThatThrownBy(() -> limitador.tentar("ana@teste.com", "10.0.0.2"))
                .isInstanceOfSatisfying(MuitasTentativasException.class, e -> {
                    assertThat(e.getSegundos()).isEqualTo(900);
                    assertThat(e.getMessage()).contains("15 minutos");
                });
    }

    @Test
    void bloqueioDeUmEmailNaoAfetaOutroEmail() {
        falhar(5, "ana@teste.com", "10.0.0.1");

        assertThatCode(() -> limitador.tentar("bia@teste.com", "10.0.0.9")).doesNotThrowAnyException();
    }

    @Test
    void bloqueioExpiraDepoisDaJanela() {
        falhar(5, "ana@teste.com", "10.0.0.1");
        relogio.avancar(Duration.ofMinutes(15));

        assertThatCode(() -> limitador.tentar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    @Test
    void loginComSucessoZeraAContagemDoEmail() {
        falhar(4, "ana@teste.com", "10.0.0.1");
        Instant reserva = limitador.tentar("ana@teste.com", "10.0.0.1");
        limitador.registrarSucesso("ana@teste.com", "10.0.0.1", reserva);
        falhar(4, "ana@teste.com", "10.0.0.1");

        assertThatCode(() -> limitador.tentar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    @Test
    void vinteFalhasDoMesmoIpBloqueiamQualquerEmail() {
        for (int i = 0; i < 20; i++) {
            limitador.tentar("pessoa" + i + "@teste.com", "10.0.0.1");
        }

        assertThatThrownBy(() -> limitador.tentar("nova@teste.com", "10.0.0.1"))
                .isInstanceOf(MuitasTentativasException.class);
    }

    @Test
    void desfazerLiberaATentativaReservada() {
        falhar(4, "ana@teste.com", "10.0.0.1");
        Instant reserva = limitador.tentar("ana@teste.com", "10.0.0.1");
        limitador.desfazer("ana@teste.com", "10.0.0.1", reserva);

        assertThatCode(() -> limitador.tentar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    @Test
    void loginComSucessoNaoContaContraOIp() {
        for (int i = 0; i < 30; i++) {
            Instant reserva = limitador.tentar("pessoa" + i + "@teste.com", "10.0.0.1");
            limitador.registrarSucesso("pessoa" + i + "@teste.com", "10.0.0.1", reserva);
        }

        assertThatCode(() -> limitador.tentar("nova@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    @Test
    void reiniciarLimpaTodoOEstado() {
        falhar(5, "ana@teste.com", "10.0.0.1");
        limitador.reiniciar();

        assertThatCode(() -> limitador.tentar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    /** Simula o fluxo do controller (reserva a tentativa e autentica devagar) em N threads. */
    private int passaramSimultaneamente(int threads, java.util.function.IntFunction<String> emails,
                                        java.util.function.IntFunction<String> ips) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch largada = new CountDownLatch(1);
        AtomicInteger passaram = new AtomicInteger();
        List<Future<?>> futuros = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            String email = emails.apply(i);
            String ip = ips.apply(i);
            futuros.add(pool.submit(() -> {
                largada.await();
                try {
                    limitador.tentar(email, ip);
                    Thread.sleep(50);
                    passaram.incrementAndGet();
                } catch (MuitasTentativasException bloqueado) {
                    // barrado pelo limite
                }
                return null;
            }));
        }
        largada.countDown();
        for (Future<?> futuro : futuros) {
            futuro.get();
        }
        pool.shutdown();
        return passaram.get();
    }

    @Test
    void rajadaSimultaneaDoMesmoEmailDeixaPassarSoOMaximo() throws Exception {
        int passaram = passaramSimultaneamente(100, i -> "ana@teste.com", i -> "10.0.1." + i);

        assertThat(passaram).isEqualTo(LimitadorDeLogin.MAXIMO_POR_EMAIL);
    }

    @Test
    void rajadaSimultaneaDoMesmoIpDeixaPassarSoOMaximo() throws Exception {
        int passaram = passaramSimultaneamente(100, i -> "pessoa" + i + "@teste.com", i -> "10.0.0.1");

        assertThat(passaram).isEqualTo(LimitadorDeLogin.MAXIMO_POR_IP);
    }
}
