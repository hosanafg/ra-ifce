package com.cozinha.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.Check;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "avaliacao_prato",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_avaliacao_prato_dia_cliente",
                columnNames = {"prato_id", "data_refeicao", "cliente_token"}
        )
)
@Check(constraints = "nota >= 1 AND nota <= 5")
@Getter @Setter @NoArgsConstructor
public class AvaliacaoPrato {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "prato_id", nullable = false)
    private Prato prato;

    @Column(name = "data_refeicao", nullable = false)
    private LocalDate dataRefeicao;

    @Column(name = "tipo_refeicao", length = 60)
    private String tipoRefeicao;

    @Column(name = "nota", nullable = false, columnDefinition = "smallint")
    private short nota;

    @Column(name = "cliente_token", nullable = false, length = 36)
    private String clienteToken;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm;
}
