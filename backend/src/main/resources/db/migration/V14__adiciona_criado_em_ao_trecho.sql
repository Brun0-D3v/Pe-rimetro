-- Data de criação do trecho, usada no limite de criações por pessoa e na moderação.
-- Os trechos anteriores ficam com criado_em nulo: a data real deles não é conhecida.
ALTER TABLE trecho ADD COLUMN criado_em TIMESTAMPTZ;

CREATE INDEX idx_trecho_criado_por_criado_em ON trecho(criado_por_id, criado_em);
