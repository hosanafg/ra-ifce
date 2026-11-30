package com.cozinha.repository;

import com.cozinha.model.Alimento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

public interface AlimentoRepository extends JpaRepository<Alimento, Long> {
    Optional<Alimento> findByNomeIgnoreCase(String nome);

    @Query("select count(i) > 0 from Insumo i where i.alimento.id = :id")
    boolean temInsumos(@Param("id") Long id);

    @Query("select count(i) > 0 from Ingrediente i where i.alimento.id = :id")
    boolean usadoEmFichaTecnica(@Param("id") Long id);

    @Query("select count(i) > 0 from ItemRetirada i where i.alimento.id = :id")
    boolean usadoEmNotaRetirada(@Param("id") Long id);
}
