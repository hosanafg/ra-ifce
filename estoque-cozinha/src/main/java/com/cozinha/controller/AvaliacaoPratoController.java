package com.cozinha.controller;

import com.cozinha.config.Perfis;
import com.cozinha.dto.Dtos.*;
import com.cozinha.service.AvaliacaoPratoService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class AvaliacaoPratoController {
    private final AvaliacaoPratoService service;

    @PostMapping("/api/avaliacoes")
    public ResponseEntity<Map<String, Object>> enviarAvaliacoes(
            @Valid @RequestBody AvaliacaoPratoLoteRequest body,
            @RequestHeader(value = "X-Cliente-Token", required = false) String headerToken,
            HttpServletRequest request) {
        String token = (body.clienteToken() != null && !body.clienteToken().isBlank())
                ? body.clienteToken()
                : headerToken;
        String ip = extrairIp(request);
        List<AvaliacaoVisitanteResponse> salvas = service.salvarLote(token, body.avaliacoes(), ip);
        return ResponseEntity.ok(Map.of(
                "mensagem", "Obrigado pela avaliação",
                "avaliacoes", salvas
        ));
    }

    @GetMapping("/api/avaliacoes")
    public List<AvaliacaoVisitanteResponse> buscarDoVisitante(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data,
            @RequestParam String token) {
        return service.buscarDoVisitante(data, token);
    }

    @GetMapping("/api/admin/avaliacoes/estatisticas")
    @PreAuthorize(Perfis.ADMIN)
    public EstatisticasAvaliacoesResponse estatisticas(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate de,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate ate,
            @RequestParam(required = false) String tipoRefeicao) {
        return service.estatisticas(de, ate, tipoRefeicao);
    }

    private static String extrairIp(HttpServletRequest req) {
        String forwarded = req.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}
