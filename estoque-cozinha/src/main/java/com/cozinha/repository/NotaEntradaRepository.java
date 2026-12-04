package com.cozinha.repository;

import com.cozinha.model.NotaEntrada;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotaEntradaRepository extends JpaRepository<NotaEntrada, Long> {
    @Modifying
    @Query("update NotaEntrada n set n.responsavel = null where n.responsavel.id = :usuarioId")
    void desvincularResponsavel(@Param("usuarioId") Long usuarioId);
}
