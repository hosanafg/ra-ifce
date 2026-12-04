package com.cozinha.repository;

import com.cozinha.model.Cardapio;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface CardapioRepository extends JpaRepository<Cardapio, Long> {
    List<Cardapio> findAllByOrderBySemanaInicioDesc();

    @Modifying
    @Query("update Cardapio c set c.criador = null where c.criador.id = :usuarioId")
    void desvincularCriador(@Param("usuarioId") Long usuarioId);
}
