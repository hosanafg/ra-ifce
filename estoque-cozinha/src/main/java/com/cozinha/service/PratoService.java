package com.cozinha.service;

import com.cozinha.dto.Dtos.*;
import com.cozinha.exception.RegraNegocioException;
import com.cozinha.model.*;
import com.cozinha.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional
public class PratoService {
    private final PratoRepository pratos;
    private final AlimentoRepository alimentos;
    private final EstoqueService estoque;

    /** Fluxo "criar novo prato": dados do Prato + ficha técnica (ingredientes) + dados da Receita. */
    public PratoResponse criar(PratoRequest r) {
        String nome = r.nome().trim();
        if (pratos.existsByNomeIgnoreCase(nome)) throw RegraNegocioException.conflito("Já existe um prato com esse nome.");

        Prato prato = new Prato();
        prato.setNome(nome);
        prato.setCategoria(normalizarCategoria(r.categoria()));

        Set<Long> vistos = new HashSet<>();
        for (IngredienteRequest ir : r.fichaTecnica()) {
            if (!vistos.add(ir.alimentoId()))
                throw RegraNegocioException.invalido("Alimento repetido na ficha técnica (id " + ir.alimentoId() + ").");
            Ingrediente ing = new Ingrediente();
            ing.setPrato(prato);
            ing.setAlimento(alimentos.findById(ir.alimentoId()).orElseThrow(() -> RegraNegocioException.naoEncontrado("Alimento " + ir.alimentoId())));
            ing.setQuantidadePorKg(ir.quantidadePorKg());
            prato.getFichaTecnica().add(ing);
        }

        Receita receita = new Receita();
        receita.setPrato(prato);
        receita.setModoPreparo(r.receita().modoPreparo());
        receita.setTempoPreparoMinutos(r.receita().tempoPreparoMinutos());
        receita.setRendimentoPorcoes(r.receita().rendimentoPorcoes());
        prato.setReceita(receita);

        return Mapeador.prato(pratos.save(prato));
    }

    /** Edita nome, ficha técnica (ingredientes) e receita de um prato já cadastrado. */
    public PratoResponse atualizar(Long id, PratoRequest r) {
        Prato prato = obter(id);
        String nome = r.nome().trim();
        if (pratos.existsByNomeIgnoreCaseAndIdNot(nome, id))
            throw RegraNegocioException.conflito("Já existe outro prato com esse nome.");

        // Monta a nova ficha primeiro: se algo for inválido, nada do prato é alterado.
        Set<Long> vistos = new HashSet<>();
        List<Ingrediente> novaFicha = new ArrayList<>();
        for (IngredienteRequest ir : r.fichaTecnica()) {
            if (!vistos.add(ir.alimentoId()))
                throw RegraNegocioException.invalido("Alimento repetido na ficha técnica (id " + ir.alimentoId() + ").");
            Ingrediente ing = new Ingrediente();
            ing.setPrato(prato);
            ing.setAlimento(alimentos.findById(ir.alimentoId()).orElseThrow(() -> RegraNegocioException.naoEncontrado("Alimento " + ir.alimentoId())));
            ing.setQuantidadePorKg(ir.quantidadePorKg());
            novaFicha.add(ing);
        }

        prato.setNome(nome);
        prato.setCategoria(normalizarCategoria(r.categoria()));
        prato.getFichaTecnica().clear();            // orphanRemoval apaga os ingredientes antigos
        prato.getFichaTecnica().addAll(novaFicha);

        Receita receita = prato.getReceita();
        if (receita == null) {
            receita = new Receita();
            receita.setPrato(prato);
            prato.setReceita(receita);
        }
        receita.setModoPreparo(r.receita().modoPreparo());
        receita.setTempoPreparoMinutos(r.receita().tempoPreparoMinutos());
        receita.setRendimentoPorcoes(r.receita().rendimentoPorcoes());

        return Mapeador.prato(prato);
    }

    @Transactional(readOnly = true)
    public List<PratoResponse> listar() {
        return pratos.findAll().stream().map(Mapeador::prato).toList();
    }

    @Transactional(readOnly = true)
    public PratoResponse buscar(Long id) {
        return Mapeador.prato(obter(id));
    }

    /** Dá para produzir 'pesoKg' (ou 'porcoes') deste prato com o estoque atual (insumos não vencidos)? */
    @Transactional(readOnly = true)
    public DisponibilidadeResponse disponibilidade(Long id, BigDecimal pesoKg, Integer porcoes) {
        Prato prato = obter(id);
        BigDecimal pesoCalculado;
        if (porcoes != null) {
            if (porcoes <= 0)
                throw RegraNegocioException.invalido("A quantidade de porções deve ser maior que zero.");
            Integer rendimento = prato.getReceita() != null ? prato.getReceita().getRendimentoPorcoes() : null;
            if (rendimento == null || rendimento <= 0) {
                return new DisponibilidadeResponse(false, List.of(
                        "Rendimento (porções por kg) não cadastrado neste prato. Edite o prato para informar quantas porções 1 kg rende."));
            }
            pesoCalculado = BigDecimal.valueOf(porcoes)
                    .divide(BigDecimal.valueOf(rendimento), 4, RoundingMode.CEILING);
        } else {
            pesoCalculado = pesoKg != null ? pesoKg : BigDecimal.ONE;
            if (pesoCalculado.signum() <= 0)
                throw RegraNegocioException.invalido("O peso em kg deve ser maior que zero.");
        }
        Map<Long, Necessidade> n = new LinkedHashMap<>();
        Necessidade.somar(n, prato, pesoCalculado);
        List<String> faltas = estoque.calcularFaltas(n);
        return new DisponibilidadeResponse(faltas.isEmpty(), faltas);
    }

    /** Pratos que podem ser produzidos agora com o estoque (por pesoKg ou por porções). */
    @Transactional(readOnly = true)
    public List<PratoResponse> disponiveis(BigDecimal pesoKg, Integer porcoes) {
        if (porcoes != null && porcoes <= 0)
            throw RegraNegocioException.invalido("A quantidade de porções deve ser maior que zero.");
        BigDecimal pesoBase = pesoKg != null ? pesoKg : BigDecimal.ONE;
        if (porcoes == null && pesoBase.signum() <= 0)
            throw RegraNegocioException.invalido("O peso em kg deve ser maior que zero.");

        List<PratoResponse> ok = new ArrayList<>();
        for (Prato p : pratos.findAll()) {
            BigDecimal pesoCalculado;
            if (porcoes != null) {
                Integer rendimento = p.getReceita() != null ? p.getReceita().getRendimentoPorcoes() : null;
                if (rendimento == null || rendimento <= 0) continue;
                pesoCalculado = BigDecimal.valueOf(porcoes)
                        .divide(BigDecimal.valueOf(rendimento), 4, RoundingMode.CEILING);
            } else {
                pesoCalculado = pesoBase;
            }
            Map<Long, Necessidade> n = new LinkedHashMap<>();
            Necessidade.somar(n, p, pesoCalculado);
            if (estoque.calcularFaltas(n).isEmpty()) ok.add(Mapeador.prato(p));
        }
        return ok;
    }

    private String normalizarCategoria(String categoria) {
        if (categoria == null || categoria.isBlank()) return null;
        return categoria.trim();
    }

    private Prato obter(Long id) {
        return pratos.findById(id).orElseThrow(() -> RegraNegocioException.naoEncontrado("Prato"));
    }
}
