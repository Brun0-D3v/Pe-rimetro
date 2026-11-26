package br.com.perimetro.integracao;

import br.com.perimetro.IntegracaoBase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;

class IndiceModeracaoIntegracaoTest extends IntegracaoBase {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void filtroModeradasPorMimTemIndice() {
        Integer total = jdbcTemplate.queryForObject(
                "select count(*) from pg_indexes where tablename = 'ocorrencia' "
                        + "and indexname = 'idx_ocorrencia_moderada_por_id'",
                Integer.class);

        assertThat(total).isEqualTo(1);
    }
}
