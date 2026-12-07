package com.cozinha.dto;

import com.cozinha.model.StatusNota;
import java.time.LocalDateTime;
import java.util.List;

public record NotaRetiradaResponse(
        Long id,
        Long cardapioId,
        StatusNota status,
        LocalDateTime criadaEm,
        LocalDateTime retiradaEm,
        List<ItemRetiradaResponse> itens) {}
