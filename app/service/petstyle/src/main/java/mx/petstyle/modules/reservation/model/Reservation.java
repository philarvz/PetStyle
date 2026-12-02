package mx.petstyle.modules.reservation.model;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import mx.petstyle.modules.catalog.model.CatalogPackage;
import mx.petstyle.modules.catalog.model.CatalogService;
import mx.petstyle.modules.pet.model.Pet;
import mx.petstyle.modules.stage.model.ReservationStage;
import mx.petstyle.modules.station.model.Station;
import mx.petstyle.modules.stylist.model.Stylist;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Reservacion de una mascota en una estacion con un estilista (RF-RSV).
 * El code `RES-####` se completa tras el primer save porque depende del
 * id auto-generado, manteniendo RN-01 (unico y secuencial) sin tabla
 * extra de secuencia.
 */
@Entity
@Table(name = "reservation")
@EntityListeners(AuditingEntityListener.class)
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 16, unique = true)
    private String code;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pet_id", nullable = false)
    private Pet pet;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "station_id", nullable = false)
    private Station station;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "stylist_id", nullable = false)
    private Stylist stylist;

    @Enumerated(EnumType.STRING)
    @Column(name = "base_kind", nullable = false, length = 10)
    private ReservationBaseKind baseKind;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "base_package_id")
    private CatalogPackage basePackage;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "base_service_id")
    private CatalogService baseService;

    @Column(name = "start_at", nullable = false)
    private LocalDateTime startAt;

    @Column(name = "end_at", nullable = false)
    private LocalDateTime endAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReservationStatus status = ReservationStatus.PENDIENTE;

    @Column(name = "total_cents", nullable = false)
    private Integer totalCents;

    @Column(length = 400)
    private String notes;

    @OneToMany(mappedBy = "reservation", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ReservationAddon> addons = new ArrayList<>();

    @OneToMany(mappedBy = "reservation", cascade = CascadeType.ALL, orphanRemoval = true)
    @jakarta.persistence.OrderBy("position ASC")
    private List<ReservationStage> stages = new ArrayList<>();

    @Column(name = "notified_at")
    private LocalDateTime notifiedAt;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public Pet getPet() { return pet; }
    public void setPet(Pet pet) { this.pet = pet; }

    public Station getStation() { return station; }
    public void setStation(Station station) { this.station = station; }

    public Stylist getStylist() { return stylist; }
    public void setStylist(Stylist stylist) { this.stylist = stylist; }

    public ReservationBaseKind getBaseKind() { return baseKind; }
    public void setBaseKind(ReservationBaseKind baseKind) { this.baseKind = baseKind; }

    public CatalogPackage getBasePackage() { return basePackage; }
    public void setBasePackage(CatalogPackage basePackage) { this.basePackage = basePackage; }

    public CatalogService getBaseService() { return baseService; }
    public void setBaseService(CatalogService baseService) { this.baseService = baseService; }

    public LocalDateTime getStartAt() { return startAt; }
    public void setStartAt(LocalDateTime startAt) { this.startAt = startAt; }

    public LocalDateTime getEndAt() { return endAt; }
    public void setEndAt(LocalDateTime endAt) { this.endAt = endAt; }

    public ReservationStatus getStatus() { return status; }
    public void setStatus(ReservationStatus status) { this.status = status; }

    public Integer getTotalCents() { return totalCents; }
    public void setTotalCents(Integer totalCents) { this.totalCents = totalCents; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public List<ReservationAddon> getAddons() { return addons; }
    public void setAddons(List<ReservationAddon> addons) { this.addons = addons; }

    public List<ReservationStage> getStages() { return stages; }
    public void setStages(List<ReservationStage> stages) { this.stages = stages; }

    public LocalDateTime getNotifiedAt() { return notifiedAt; }
    public void setNotifiedAt(LocalDateTime notifiedAt) { this.notifiedAt = notifiedAt; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
