package com.cozinha.dto;

import java.util.List;

public record PratoResponse(
        Long id,
        String nome,
        String categoria,
        List<IngredienteResponse> fichaTecnica,
        ReceitaDto receita) {}
