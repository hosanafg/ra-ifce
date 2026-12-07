package com.cozinha.dto;

import com.cozinha.model.Papel;
import jakarta.validation.constraints.Size;

public record AlterarUsuarioRequest(
        @Size(max = 100) String nome,
        Papel papel,
        Boolean ativo,
        @Size(min = 6, max = 100) String novaSenha) {}
