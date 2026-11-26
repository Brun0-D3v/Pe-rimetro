-- Uma avaliação por usuário e trecho (D6). Duplicatas antigas do mesmo usuário são removidas
-- (fica a mais recente); avaliações anônimas (usuario_id nulo) não são tocadas.
DELETE FROM avaliacao a
USING avaliacao b
WHERE a.usuario_id IS NOT NULL
  AND a.usuario_id = b.usuario_id
  AND a.trecho_id = b.trecho_id
  AND (a.criado_em < b.criado_em OR (a.criado_em = b.criado_em AND a.id < b.id));

-- Recalcula o que ficou desatualizado pela remoção (mesmos pesos de CalculadoraIndice).
UPDATE trecho t
SET total_avaliacoes = r.total,
    indice_atual = r.indice
FROM (
    SELECT trecho_id,
           COUNT(*) AS total,
           ROUND(AVG(nota_calcada) * 0.25 + AVG(nota_acessibilidade) * 0.25 + AVG(nota_iluminacao) * 0.15
                 + AVG(nota_arborizacao) * 0.15 + AVG(nota_travessias) * 0.10 + AVG(nota_mobiliario) * 0.10, 2) AS indice
    FROM avaliacao
    GROUP BY trecho_id
) r
WHERE t.id = r.trecho_id;

ALTER TABLE avaliacao ADD COLUMN atualizado_em TIMESTAMPTZ;
UPDATE avaliacao SET atualizado_em = criado_em;
ALTER TABLE avaliacao ALTER COLUMN atualizado_em SET NOT NULL;

CREATE UNIQUE INDEX uq_avaliacao_usuario_trecho
    ON avaliacao (usuario_id, trecho_id)
    WHERE usuario_id IS NOT NULL;
