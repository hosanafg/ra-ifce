package com.cozinha.controller;

import com.cozinha.config.Perfis;
import com.cozinha.dto.Dtos.*;
import com.cozinha.service.PratoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/pratos")
@RequiredArgsConstructor
public class PratoController {
    private final PratoService pratos;

    @PostMapping
    @PreAuthorize(Perfis.NUTRICIONISTA)
    public ResponseEntity<PratoResponse> criar(@Valid @RequestBody PratoRequest r) {
        return ResponseEntity.status(HttpStatus.CREATED).body(pratos.criar(r));
    }

    /** Edita o prato: nome, ficha técnica e receita (a ficha enviada substitui a anterior). */
    @PutMapping("/{id}")
    @PreAuthorize(Perfis.NUTRICIONISTA)
    public PratoResponse atualizar(@PathVariable Long id, @Valid @RequestBody PratoRequest r) {
        return pratos.atualizar(id, r);
    }

    @GetMapping
    @PreAuthorize(Perfis.QUALQUER_CONTA)
    public List<PratoResponse> listar() { return pratos.listar(); }

    /** Pratos que o estoque atual consegue produzir no peso (kg) ou quantidade de porções informada. */
    @GetMapping("/disponiveis")
    @PreAuthorize(Perfis.NUTRICIONISTA)
    public List<PratoResponse> disponiveis(
            @RequestParam(required = false) BigDecimal pesoKg,
            @RequestParam(required = false) Integer porcoes) {
        return pratos.disponiveis(pesoKg, porcoes);
    }

    @GetMapping("/{id}")
    @PreAuthorize(Perfis.QUALQUER_CONTA)
    public PratoResponse buscar(@PathVariable Long id) { return pratos.buscar(id); }

    @GetMapping("/{id}/disponibilidade")
    @PreAuthorize(Perfis.NUTRICIONISTA)
    public DisponibilidadeResponse disponibilidade(
            @PathVariable Long id,
            @RequestParam(required = false) BigDecimal pesoKg,
            @RequestParam(required = false) Integer porcoes) {
        return pratos.disponibilidade(id, pesoKg, porcoes);
    }
}
