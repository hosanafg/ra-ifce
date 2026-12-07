package com.cozinha.dto;

import com.cozinha.model.Papel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RegistroRequest(
        @NotBlank @Size(min = 3, max = 50) String login,
        @Size(max = 100) String senha,
        @NotBlank @Size(max = 100) String nome,
        @NotNull Papel papel) {}
