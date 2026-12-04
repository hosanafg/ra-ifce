package com.cozinha.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record AvaliacaoPratoItemRequest(
        @NotNull Long pratoId,
        @NotNull LocalDate data,
        @NotNull @Min(1) @Max(5) Integer nota,
        @Size(max = 60) String tipoRefeicao) {}
