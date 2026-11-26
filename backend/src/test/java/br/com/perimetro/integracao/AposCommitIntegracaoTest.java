package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import br.com.perimetro.service.AposCommit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;

class AposCommitIntegracaoTest extends IntegracaoBase {

    @Autowired
    private PlatformTransactionManager gerenciadorDeTransacoes;

    @Test
    void executaSoDepoisDoCommit() {
        AtomicBoolean executou = new AtomicBoolean();

        new TransactionTemplate(gerenciadorDeTransacoes).executeWithoutResult(status -> {
            AposCommit.executar(() -> executou.set(true));
            assertThat(executou).isFalse();
        });

        assertThat(executou).isTrue();
    }

    @Test
    void naoExecutaQuandoATransacaoEDesfeita() {
        AtomicBoolean executou = new AtomicBoolean();

        new TransactionTemplate(gerenciadorDeTransacoes).executeWithoutResult(status -> {
            AposCommit.executar(() -> executou.set(true));
            status.setRollbackOnly();
        });

        assertThat(executou).isFalse();
    }

    @Test
    void semTransacaoExecutaNaHora() {
        AtomicBoolean executou = new AtomicBoolean();

        AposCommit.executar(() -> executou.set(true));

        assertThat(executou).isTrue();
    }
}
