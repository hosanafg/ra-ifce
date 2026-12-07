package com.cozinha.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RedefinirSenhaPrimeiroAcessoRequest(
        @NotBlank @Size(min = 6, max = 100) String novaSenha,
        @NotBlank String confirmarSenha) {}
