package br.com.perimetro.service;

import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Adia efeitos fora do banco (como apagar um arquivo) para depois do commit: se a transação for
 * desfeita, o efeito não acontece. Sem transação ativa, executa na hora.
 */
public final class AposCommit {

    private AposCommit() {
    }

    public static void executar(Runnable acao) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            acao.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                acao.run();
            }
        });
    }
}
