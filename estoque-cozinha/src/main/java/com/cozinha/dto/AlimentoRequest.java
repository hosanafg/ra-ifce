package com.cozinha.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AlimentoRequest(
        @NotBlank @Size(max = 100) String nome,
        @Size(max = 20) String unidade,
        @Size(max = 40) String categoria) {}
