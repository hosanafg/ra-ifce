package com.cozinha.repository;

import com.cozinha.model.NotaRetirada;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface NotaRetiradaRepository extends JpaRepository<NotaRetirada, Long> {
    boolean existsByCardapioId(Long cardapioId);
    Optional<NotaRetirada> findByCardapioId(Long cardapioId);
    List<NotaRetirada> findByCardapioIdIn(Collection<Long> cardapioIds);
}
