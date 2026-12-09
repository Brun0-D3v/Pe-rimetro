package br.com.perimetro.entity;

import br.com.perimetro.dto.PontoDto;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "trecho")
public class Trecho {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 150)
    private String nome;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<PontoDto> geometria;

    @Column(nullable = false)
    private double latitude;

    @Column(nullable = false)
    private double longitude;

    @Column(name = "indice_atual", precision = 4, scale = 2)
    private BigDecimal indiceAtual;

    @Column(name = "total_avaliacoes", nullable = false)
    private int totalAvaliacoes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AtivoInativo status;

    // Nulo nos trechos anônimos criados antes da Sprint 04.
    @Column(name = "criado_por_id")
    private UUID criadoPorId;

    // Nulo nos trechos criados antes da migration V14 (a data real não é conhecida).
    @Column(name = "criado_em", updatable = false)
    private Instant criadoEm;

    @ManyToOne(fetch = FetchType.LAZY)
    // Opcional desde a V15: o trecho pode ser cadastrado sem região.
    @JoinColumn(name = "regiao_id")
    private Regiao regiao;

    protected Trecho() {
    }

    public Trecho(String nome, List<PontoDto> geometria, double latitude, double longitude,
                  AtivoInativo status, Regiao regiao) {
        this.nome = nome;
        this.geometria = geometria;
        this.latitude = latitude;
        this.longitude = longitude;
        this.status = status;
        this.regiao = regiao;
        this.criadoEm = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public UUID getCriadoPorId() {
        return criadoPorId;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }

    public void registrarAutor(UUID criadoPorId) {
        this.criadoPorId = criadoPorId;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public List<PontoDto> getGeometria() {
        return geometria;
    }

    public void setGeometria(List<PontoDto> geometria) {
        this.geometria = geometria;
    }

    public double getLatitude() {
        return latitude;
    }

    public void setLatitude(double latitude) {
        this.latitude = latitude;
    }

    public double getLongitude() {
        return longitude;
    }

    public void setLongitude(double longitude) {
        this.longitude = longitude;
    }

    public BigDecimal getIndiceAtual() {
        return indiceAtual;
    }

    public int getTotalAvaliacoes() {
        return totalAvaliacoes;
    }

    // Único ponto de escrita do índice: chamado pelo AvaliacaoService após recalcular.
    public void registrarIndice(BigDecimal indiceAtual, int totalAvaliacoes) {
        this.indiceAtual = indiceAtual;
        this.totalAvaliacoes = totalAvaliacoes;
    }

    public AtivoInativo getStatus() {
        return status;
    }

    public void setStatus(AtivoInativo status) {
        this.status = status;
    }

    public Regiao getRegiao() {
        return regiao;
    }

    public void setRegiao(Regiao regiao) {
        this.regiao = regiao;
    }
}
