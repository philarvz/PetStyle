package mx.petstyle.modules.reservation.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import mx.petstyle.modules.catalog.model.CatalogService;

/**
 * Servicio adicional (add-on) enganchado a una reservacion (RF-RSV-05).
 * Guardamos la referencia al catalog_service y una copia congelada del
 * precio y duracion al momento de agendar, para que ajustes futuros al
 * catalogo no distorsionen los totales historicos.
 */
@Entity
@Table(name = "reservation_addon")
public class ReservationAddon {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reservation_id", nullable = false)
    private Reservation reservation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    private CatalogService service;

    @Column(name = "price_cents", nullable = false)
    private Integer priceCents;

    @Column(name = "duration_min", nullable = false)
    private Integer durationMin;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Reservation getReservation() { return reservation; }
    public void setReservation(Reservation reservation) { this.reservation = reservation; }

    public CatalogService getService() { return service; }
    public void setService(CatalogService service) { this.service = service; }

    public Integer getPriceCents() { return priceCents; }
    public void setPriceCents(Integer priceCents) { this.priceCents = priceCents; }

    public Integer getDurationMin() { return durationMin; }
    public void setDurationMin(Integer durationMin) { this.durationMin = durationMin; }
}
