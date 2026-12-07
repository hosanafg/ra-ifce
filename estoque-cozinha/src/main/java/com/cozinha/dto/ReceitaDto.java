package com.cozinha.dto;

import jakarta.validation.constraints.NotBlank;

public record ReceitaDto(@NotBlank String modoPreparo, Integer tempoPreparoMinutos, Integer rendimentoPorcoes) {}
