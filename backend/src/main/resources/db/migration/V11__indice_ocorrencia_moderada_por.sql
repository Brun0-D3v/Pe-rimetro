-- Usado pelo filtro "moderadas por mim" da moderação (OcorrenciaRepository.buscarParaModeracao).
CREATE INDEX idx_ocorrencia_moderada_por_id ON ocorrencia(moderada_por_id);
