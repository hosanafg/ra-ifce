package com.cozinha.dto;

public record TokenResponse(String token, String tipo, long expiraEmMinutos, UsuarioResponse usuario) {}
