package br.com.perimetro.repository;

import br.com.perimetro.entity.Avaliacao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface AvaliacaoRepository extends JpaRepository<Avaliacao, UUID> {

    Optional<Avaliacao> findByTrechoIdAndUsuarioId(UUID trechoId, UUID usuarioId);

    long countByTrechoId(UUID trechoId);

    long countByUsuarioId(UUID usuarioId);

    @EntityGraph(attributePaths = "trecho")
    Page<Avaliacao> findByUsuarioId(UUID usuarioId, Pageable pageable);

    @Query("""
            select avg(a.notaCalcada) as calcada,
                   avg(a.notaAcessibilidade) as acessibilidade,
                   avg(a.notaIluminacao) as iluminacao,
                   avg(a.notaArborizacao) as arborizacao,
                   avg(a.notaTravessias) as travessias,
                   avg(a.notaMobiliario) as mobiliario
            from Avaliacao a
            where a.trecho.id = :trechoId
            """)
    MediasPorDimensao mediasPorDimensao(@Param("trechoId") UUID trechoId);

    @Query("""
            select avg(a.notaCalcada) as calcada,
                   avg(a.notaAcessibilidade) as acessibilidade,
                   avg(a.notaIluminacao) as iluminacao,
                   avg(a.notaArborizacao) as arborizacao,
                   avg(a.notaTravessias) as travessias,
                   avg(a.notaMobiliario) as mobiliario
            from Avaliacao a
            where a.trecho.status = br.com.perimetro.entity.AtivoInativo.ATIVO
              and (:regiaoId is null or a.trecho.regiao.id = :regiaoId)
            """)
    MediasPorDimensao mediasGerais(@Param("regiaoId") UUID regiaoId);

    @Query("""
            select count(a) from Avaliacao a
            where a.trecho.status = br.com.perimetro.entity.AtivoInativo.ATIVO
              and (:regiaoId is null or a.trecho.regiao.id = :regiaoId)
            """)
    long contarAtivas(@Param("regiaoId") UUID regiaoId);

    interface MediasPorDimensao {
        Double getCalcada();

        Double getAcessibilidade();

        Double getIluminacao();

        Double getArborizacao();

        Double getTravessias();

        Double getMobiliario();
    }
}
