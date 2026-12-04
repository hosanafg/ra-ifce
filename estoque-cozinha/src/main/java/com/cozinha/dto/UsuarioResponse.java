package com.cozinha.dto;

import com.cozinha.model.Papel;

public record UsuarioResponse(
        Long id,
        String login,
        String nome,
        Papel papel,
        boolean ativo,
        boolean precisaRedefinirSenha) {}
