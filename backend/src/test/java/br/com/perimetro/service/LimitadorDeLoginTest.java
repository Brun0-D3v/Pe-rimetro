package br.com.perimetro.service;

import br.com.perimetro.exception.MuitasTentativasException;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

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
            limitador.registrarFalha(email, ip);
        }
    }

    @Test
    void quatroFalhasDoMesmoEmailAindaNaoBloqueiam() {
        falhar(4, "ana@teste.com", "10.0.0.1");

        assertThatCode(() -> limitador.verificar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    @Test
    void cincoFalhasDoMesmoEmailBloqueiamPorQuinzeMinutos() {
        falhar(5, "ana@teste.com", "10.0.0.1");

        assertThatThrownBy(() -> limitador.verificar("ana@teste.com", "10.0.0.2"))
                .isInstanceOfSatisfying(MuitasTentativasException.class, e -> {
                    assertThat(e.getSegundos()).isEqualTo(900);
                    assertThat(e.getMessage()).contains("15 minutos");
                });
    }

    @Test
    void bloqueioDeUmEmailNaoAfetaOutroEmail() {
        falhar(5, "ana@teste.com", "10.0.0.1");

        assertThatCode(() -> limitador.verificar("bia@teste.com", "10.0.0.9")).doesNotThrowAnyException();
    }

    @Test
    void bloqueioExpiraDepoisDaJanela() {
        falhar(5, "ana@teste.com", "10.0.0.1");
        relogio.avancar(Duration.ofMinutes(15));

        assertThatCode(() -> limitador.verificar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    @Test
    void loginComSucessoZeraAContagemDoEmail() {
        falhar(4, "ana@teste.com", "10.0.0.1");
        limitador.registrarSucesso("ana@teste.com");
        falhar(4, "ana@teste.com", "10.0.0.1");

        assertThatCode(() -> limitador.verificar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }

    @Test
    void vinteFalhasDoMesmoIpBloqueiamQualquerEmail() {
        for (int i = 0; i < 20; i++) {
            limitador.registrarFalha("pessoa" + i + "@teste.com", "10.0.0.1");
        }

        assertThatThrownBy(() -> limitador.verificar("nova@teste.com", "10.0.0.1"))
                .isInstanceOf(MuitasTentativasException.class);
    }

    @Test
    void reiniciarLimpaTodoOEstado() {
        falhar(5, "ana@teste.com", "10.0.0.1");
        limitador.reiniciar();

        assertThatCode(() -> limitador.verificar("ana@teste.com", "10.0.0.1")).doesNotThrowAnyException();
    }
}
