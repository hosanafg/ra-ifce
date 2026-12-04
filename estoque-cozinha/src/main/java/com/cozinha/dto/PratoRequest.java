package com.cozinha.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record PratoRequest(
        @NotBlank @Size(max = 150) String nome,
        @Size(max = 60) String categoria,
        @NotEmpty List<@Valid IngredienteRequest> fichaTecnica,
        @NotNull @Valid ReceitaDto receita) {}
