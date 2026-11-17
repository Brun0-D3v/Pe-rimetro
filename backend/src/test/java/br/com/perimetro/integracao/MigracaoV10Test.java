package br.com.perimetro.integracao;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Testcontainers
class MigracaoV10Test {

    @Container
    static final PostgreSQLContainer BANCO = new PostgreSQLContainer("postgres:17");

    private static final String REGIAO = "00000000-0000-0000-0000-0000000000a1";
    private static final String TRECHO = "00000000-0000-0000-0000-0000000000b1";
    private static final String USUARIO = "00000000-0000-0000-0000-0000000000c1";

    private Flyway flyway(String alvo) {
        var configuracao = Flyway.configure()
                .dataSource(BANCO.getJdbcUrl(), BANCO.getUsername(), BANCO.getPassword());
        if (alvo != null) {
            configuracao.target(alvo);
        }
        return configuracao.load();
    }

    private Connection conectar() throws SQLException {
        return DriverManager.getConnection(BANCO.getJdbcUrl(), BANCO.getUsername(), BANCO.getPassword());
    }

    private void avaliacao(Statement s, String usuario, int nota, String criadoEm) throws SQLException {
        String autor = usuario == null ? "NULL" : "'" + usuario + "'";
        s.execute("INSERT INTO avaliacao (trecho_id, usuario_id, nota_calcada, nota_acessibilidade, nota_iluminacao,"
                + " nota_arborizacao, nota_travessias, nota_mobiliario, criado_em) VALUES ('" + TRECHO + "', " + autor
                + ", " + nota + ", " + nota + ", " + nota + ", " + nota + ", " + nota + ", " + nota
                + ", '" + criadoEm + "')");
    }

    @Test
    void mantemAMaisRecenteDeCadaUsuarioRecalculaOTrechoEImpedeNovasDuplicatas() throws Exception {
        flyway("9").migrate();
        try (Connection c = conectar(); Statement s = c.createStatement()) {
            s.execute("INSERT INTO regiao (id, nome) VALUES ('" + REGIAO + "', 'Centro')");
            s.execute("INSERT INTO trecho (id, nome, geometria, latitude, longitude, indice_atual, total_avaliacoes, regiao_id)"
                    + " VALUES ('" + TRECHO + "', 'Rua A', '[]'::jsonb, -8.0, -34.0, 4.67, 3, '" + REGIAO + "')");
            s.execute("INSERT INTO usuario (id, nome, email, senha_hash, perfil)"
                    + " VALUES ('" + USUARIO + "', 'Ana', 'ana@teste.com', 'x', 'CIDADAO')");
            avaliacao(s, USUARIO, 2, "2026-11-01T10:00:00Z");
            avaliacao(s, USUARIO, 8, "2026-11-02T10:00:00Z");
            avaliacao(s, null, 4, "2026-11-03T10:00:00Z");
        }

        flyway(null).migrate();

        try (Connection c = conectar(); Statement s = c.createStatement()) {
            ResultSet avaliacoes = s.executeQuery("SELECT count(*) FROM avaliacao");
            avaliacoes.next();
            assertThat(avaliacoes.getInt(1)).isEqualTo(2);

            ResultSet trecho = s.executeQuery("SELECT total_avaliacoes, indice_atual FROM trecho WHERE id = '" + TRECHO + "'");
            trecho.next();
            assertThat(trecho.getInt("total_avaliacoes")).isEqualTo(2);
            assertThat(trecho.getBigDecimal("indice_atual")).isEqualByComparingTo("6.00");

            ResultSet nulos = s.executeQuery("SELECT count(*) FROM avaliacao WHERE atualizado_em IS NULL");
            nulos.next();
            assertThat(nulos.getInt(1)).isZero();

            assertThatThrownBy(() -> s.execute(
                    "INSERT INTO avaliacao (trecho_id, usuario_id, nota_calcada, nota_acessibilidade, nota_iluminacao,"
                            + " nota_arborizacao, nota_travessias, nota_mobiliario, criado_em, atualizado_em)"
                            + " VALUES ('" + TRECHO + "', '" + USUARIO + "', 5, 5, 5, 5, 5, 5, now(), now())"))
                    .isInstanceOf(SQLException.class)
                    .hasMessageContaining("uq_avaliacao_usuario_trecho");
        }
    }
}
