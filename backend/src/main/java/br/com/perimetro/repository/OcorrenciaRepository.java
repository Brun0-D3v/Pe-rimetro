package br.com.perimetro.repository;

import br.com.perimetro.entity.Ocorrencia;
import br.com.perimetro.entity.StatusOcorrencia;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OcorrenciaRepository extends JpaRepository<Ocorrencia, UUID> {

    @EntityGraph(attributePaths = {"trecho", "categoria"})
    Page<Ocorrencia> findByTrechoIdAndStatus(UUID trechoId, StatusOcorrencia status, Pageable pageable);

    @EntityGraph(attributePaths = {"trecho", "categoria"})
    Page<Ocorrencia> findByUsuarioId(UUID usuarioId, Pageable pageable);

    @EntityGraph(attributePaths = {"trecho", "categoria"})
    Page<Ocorrencia> findByUsuarioIdAndStatus(UUID usuarioId, StatusOcorrencia status, Pageable pageable);

    @EntityGraph(attributePaths = {"trecho", "categoria"})
    @Query("""
            select o from Ocorrencia o
            where (:status is null or o.status = :status)
              and (:moderador is null or o.moderadaPorId = :moderador)
            """)
    Page<Ocorrencia> buscarParaModeracao(@Param("status") StatusOcorrencia status,
                                         @Param("moderador") UUID moderador, Pageable pageable);

    @Query("select o.trecho.id as trechoId, count(o) as total from Ocorrencia o "
            + "where o.status = br.com.perimetro.entity.StatusOcorrencia.VISIVEL group by o.trecho.id")
    List<ContagemPorTrecho> contarVisiveisPorTrecho();

    @Query("""
            select o.categoria.id as categoriaId, o.categoria.nome as categoriaNome, count(o) as total
            from Ocorrencia o
            where o.status = br.com.perimetro.entity.StatusOcorrencia.VISIVEL
              and (:regiaoId is null or o.trecho.regiao.id = :regiaoId)
            group by o.categoria.id, o.categoria.nome
            order by count(o) desc, o.categoria.nome
            """)
    List<ContagemPorCategoria> contarVisiveisPorCategoria(@Param("regiaoId") UUID regiaoId);

    interface ContagemPorCategoria {
        UUID getCategoriaId();

        String getCategoriaNome();

        long getTotal();
    }

    // Trava a linha da ocorrência até o fim da transação: dois envios simultâneos de foto
    // contam e gravam um de cada vez, e o limite de fotos não é ultrapassado.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Ocorrencia o where o.id = :id")
    Optional<Ocorrencia> buscarParaAtualizacao(@Param("id") UUID id);

    long countByUsuarioId(UUID usuarioId);

    interface ContagemPorTrecho {
        UUID getTrechoId();

        long getTotal();
    }

    @EntityGraph(attributePaths = {"trecho", "categoria"})
    @Query("""
            select o from Ocorrencia o
            where o.status = br.com.perimetro.entity.StatusOcorrencia.VISIVEL
              and (:regiaoId is null or o.trecho.regiao.id = :regiaoId)
              and (:categoriaId is null or o.categoria.id = :categoriaId)
            """)
    Page<Ocorrencia> buscarVisiveis(@Param("regiaoId") UUID regiaoId, @Param("categoriaId") UUID categoriaId,
                                    Pageable pageable);
}
