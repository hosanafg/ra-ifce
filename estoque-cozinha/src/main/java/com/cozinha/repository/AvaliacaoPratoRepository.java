package com.cozinha.repository;

import com.cozinha.model.AvaliacaoPrato;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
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
            order by a.dataRefeicao asc, a.atualizadoEm desc
            """)
    List<AvaliacaoPrato> listarTodasComPrato();

    @Query("select distinct a.tipoRefeicao from AvaliacaoPrato a where a.tipoRefeicao is not null order by a.tipoRefeicao asc")
    List<String> listarTiposRefeicao();
}
