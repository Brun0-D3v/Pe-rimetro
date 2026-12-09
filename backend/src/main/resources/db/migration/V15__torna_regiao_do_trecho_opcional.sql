-- A região deixa de ser obrigatória ao cadastrar um trecho (o formulário do mapa não pede mais).
-- Trechos sem região continuam no mapa e no Dashboard; só não entram nos filtros por região.
ALTER TABLE trecho ALTER COLUMN regiao_id DROP NOT NULL;
