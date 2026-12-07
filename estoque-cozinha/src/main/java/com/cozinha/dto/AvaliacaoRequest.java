package com.cozinha.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AvaliacaoRequest(
        @NotNull Long itemCardapioId,
        @NotBlank @Size(max = 100) String nomeAvaliador,
        @NotNull @Min(1) @Max(5) Integer nota) {}
