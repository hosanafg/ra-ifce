package com.cozinha.repository;

import com.cozinha.model.AvaliacaoPrato;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AvaliacaoPratoRepository extends JpaRepository<AvaliacaoPrato, Long> {
    Optional<AvaliacaoPrato> findByPratoIdAndDataRefeicaoAndClienteToken(
            Long pratoId, LocalDate dataRefeicao, String clienteToken);

    List<AvaliacaoPrato> findByDataRefeicaoAndClienteToken(
            LocalDate dataRefeicao, String clienteToken);

    @Query("""
            select a from AvaliacaoPrato a
            join fetch a.prato p
            where (:de is null or a.dataRefeicao >= :de)
              and (:ate is null or a.dataRefeicao <= :ate)
              and (:tipo is null or lower(a.tipoRefeicao) = lower(:tipo))
            order by a.dataRefeicao asc, a.atualizadoEm desc
            """)
    List<AvaliacaoPrato> buscarParaEstatisticas(
            @Param("de") LocalDate de,
            @Param("ate") LocalDate ate,
            @Param("tipo") String tipo);

    @Query("select distinct a.tipoRefeicao from AvaliacaoPrato a where a.tipoRefeicao is not null order by a.tipoRefeicao asc")
    List<String> listarTiposRefeicao();
}
