package br.com.perimetro.repository;

import br.com.perimetro.entity.AtivoInativo;
import br.com.perimetro.entity.Trecho;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TrechoRepository extends JpaRepository<Trecho, UUID> {

    List<Trecho> findByRegiaoId(UUID regiaoId);

    long countByCriadoPorIdAndCriadoEmAfter(UUID criadoPorId, Instant desde);

    // Trava a linha do trecho até o fim da transação, para que duas avaliações
    // simultâneas não se atropelem ao recalcular o índice.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Trecho t where t.id = :id")
    Optional<Trecho> buscarParaAtualizacao(@Param("id") UUID id);

    @Query("""
            select t from Trecho t left join fetch t.regiao r
            where t.status = br.com.perimetro.entity.AtivoInativo.ATIVO
              and (:regiaoId is null or r.id = :regiaoId)
            """)
    List<Trecho> buscarAtivos(@Param("regiaoId") UUID regiaoId);

    @Query(value = """
            select t from Trecho t left join fetch t.regiao
            where (:status is null or t.status = :status)
            order by t.criadoEm desc nulls last, t.id desc
            """,
            countQuery = """
            select count(t) from Trecho t
            where (:status is null or t.status = :status)
            """)
    Page<Trecho> buscarParaModeracao(@Param("status") AtivoInativo status, Pageable pageable);
}
