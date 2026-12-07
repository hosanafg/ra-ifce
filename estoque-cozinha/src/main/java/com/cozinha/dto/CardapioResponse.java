package com.cozinha.dto;

import com.cozinha.model.StatusNota;
import java.time.LocalDate;
import java.util.List;

public record CardapioResponse(
        Long id,
        LocalDate semanaInicio,
        String criadoPor,
        Long notaRetiradaId,
        StatusNota statusNotaRetirada,
        List<ItemCardapioResponse> itens) {}
