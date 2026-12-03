package mx.petstyle.modules.reservation.service;

import jakarta.persistence.EntityManager;
import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.catalog.model.CatalogPackage;
import mx.petstyle.modules.catalog.model.CatalogService;
import mx.petstyle.modules.catalog.model.ServiceKind;
import mx.petstyle.modules.catalog.repository.CatalogPackageRepository;
import mx.petstyle.modules.catalog.repository.CatalogServiceRepository;
import mx.petstyle.modules.pet.model.Pet;
import mx.petstyle.modules.pet.repository.PetRepository;
import mx.petstyle.modules.reservation.dto.SaveReservationRequest;
import mx.petstyle.modules.reservation.model.Reservation;
import mx.petstyle.modules.reservation.model.ReservationAddon;
import mx.petstyle.modules.reservation.model.ReservationBaseKind;
import mx.petstyle.modules.reservation.model.ReservationStatus;
import mx.petstyle.modules.reservation.repository.ReservationRepository;
import mx.petstyle.modules.station.model.Station;
import mx.petstyle.modules.station.repository.StationRepository;
import mx.petstyle.modules.stylist.model.Stylist;
import mx.petstyle.modules.stylist.repository.StylistRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
public class ReservationService {

    private static final Set<ReservationStatus> CONFIRMABLE =
            EnumSet.of(ReservationStatus.PENDIENTE);

    private final ReservationRepository repository;
    private final PetRepository petRepository;
    private final StationRepository stationRepository;
    private final StylistRepository stylistRepository;
    private final CatalogPackageRepository packageRepository;
    private final CatalogServiceRepository serviceRepository;
    private final EntityManager entityManager;
    private final mx.petstyle.modules.audit.service.AuditService auditService;

    public ReservationService(ReservationRepository repository,
                              PetRepository petRepository,
                              StationRepository stationRepository,
                              StylistRepository stylistRepository,
                              CatalogPackageRepository packageRepository,
                              CatalogServiceRepository serviceRepository,
                              EntityManager entityManager,
                              mx.petstyle.modules.audit.service.AuditService auditService) {
        this.repository = repository;
        this.petRepository = petRepository;
        this.stationRepository = stationRepository;
        this.stylistRepository = stylistRepository;
        this.packageRepository = packageRepository;
        this.serviceRepository = serviceRepository;
        this.entityManager = entityManager;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<Reservation> listForDay(LocalDate date, ReservationStatus statusFilter) {
        LocalDateTime dayStart = date.atStartOfDay();
        LocalDateTime dayEnd = date.plusDays(1).atStartOfDay();
        List<Reservation> items = statusFilter != null
                ? repository.findByStatusForDay(statusFilter, dayStart, dayEnd)
                : repository.findForDay(dayStart, dayEnd);
        // findForDay ya hace fetch de addons; forzamos la inicializacion
        // de stages aqui para que el DTO pueda calcular progreso y etapa
        // actual (una segunda query por reservacion, aceptable para la
        // agenda de un dia).
        items.forEach(r -> r.getStages().size());
        return items;
    }

    @Transactional(readOnly = true)
    public long countPending() {
        // El badge del sidebar y el boton "Confirmar citas" deben
        // reflejar el mismo universo: las pendientes del dia de hoy.
        // Asi evitamos que el badge diga "3" y el boton quede en gris.
        LocalDate today = LocalDate.now();
        return repository.findByStatusForDay(
                        ReservationStatus.PENDIENTE,
                        today.atStartOfDay(),
                        today.plusDays(1).atStartOfDay())
                .size();
    }

    @Transactional(readOnly = true)
    public List<Reservation> history(int days) {
        LocalDate today = LocalDate.now();
        LocalDateTime to = today.atStartOfDay();
        LocalDateTime from = today.minusDays(Math.max(1, Math.min(days, 90))).atStartOfDay();
        List<Reservation> items = repository.findBetweenOrderDesc(from, to);
        items.forEach(r -> r.getStages().size());
        return items;
    }

    @Transactional(readOnly = true)
    public Reservation get(Long id) {
        Reservation res = repository.findByIdFetching(id)
                .orElseThrow(() -> ApiException.notFound("Reservación no encontrada: " + id));
        res.getStages().size();
        return res;
    }

    @Transactional
    public Reservation create(SaveReservationRequest r) {
        Reservation res = new Reservation();
        res.setStatus(ReservationStatus.PENDIENTE);
        apply(res, r, null);
        // Primer save para asignar id, luego se completa el code RES-#### (RN-01).
        Reservation saved = repository.saveAndFlush(res);
        saved.setCode(formatCode(saved.getId()));
        Reservation stored = repository.save(saved);
        auditService.record(
                "RESERVATION_CREATED",
                "Reservation",
                stored.getId(),
                "Reservación creada " + stored.getCode(),
                java.util.Map.of("stationId", stored.getStation().getId(),
                        "startAt", stored.getStartAt().toString()));
        return stored;
    }

    @Transactional
    public Reservation update(Long id, SaveReservationRequest r) {
        Reservation res = get(id);
        if (res.getStatus() == ReservationStatus.ENTREGADA
                || res.getStatus() == ReservationStatus.CANCELADA) {
            throw ApiException.badRequest(
                    "No se puede editar una reservacion " + res.getStatus());
        }
        apply(res, r, id);
        Reservation stored = repository.save(res);
        auditService.record(
                "RESERVATION_UPDATED",
                "Reservation",
                stored.getId(),
                "Reservación actualizada " + stored.getCode());
        return stored;
    }

    @Transactional
    public Reservation changeStatus(Long id, ReservationStatus newStatus) {
        Reservation res = get(id);
        res.setStatus(newStatus);
        return repository.save(res);
    }

    @Transactional
    public void delete(Long id) {
        Reservation res = get(id);
        repository.delete(res);
    }

    /**
     * Confirma en lote: cambia a CONFIRMADA todas las PENDIENTE del dia.
     * Si viene ids no vacio, respeta solo esas.
     */
    @Transactional
    public int confirmPending(LocalDate date, List<Long> ids) {
        List<Reservation> candidates = ids != null && !ids.isEmpty()
                ? repository.findAllById(ids)
                : repository.findByStatusForDay(ReservationStatus.PENDIENTE,
                        date.atStartOfDay(), date.plusDays(1).atStartOfDay());

        int updated = 0;
        for (Reservation res : candidates) {
            if (CONFIRMABLE.contains(res.getStatus())) {
                res.setStatus(ReservationStatus.CONFIRMADA);
                updated++;
            }
        }
        return updated;
    }

    // --------------------------------------------------------------
    //  Reglas de negocio
    // --------------------------------------------------------------

    private void apply(Reservation res, SaveReservationRequest r, Long ignoreId) {
        Pet pet = petRepository.findByIdWithTutor(r.petId())
                .orElseThrow(() -> ApiException.badRequest("Mascota invalida: " + r.petId()));
        Station station = stationRepository.findById(r.stationId())
                .orElseThrow(() -> ApiException.badRequest("Estación inválida: " + r.stationId()));
        if (!station.isActive()) {
            throw ApiException.badRequest("La estación '" + station.getName() + "' no está activa");
        }
        Stylist stylist = stylistRepository.findById(r.stylistId())
                .orElseThrow(() -> ApiException.badRequest("Estilista invalido: " + r.stylistId()));
        if (!stylist.isActive()) {
            throw ApiException.badRequest("El estilista '" + stylist.getName() + "' no esta activo");
        }

        int baseDuration;
        int basePrice;
        CatalogPackage basePackage = null;
        CatalogService baseService = null;
        if (r.baseKind() == ReservationBaseKind.PACKAGE) {
            if (r.packageId() == null) {
                throw ApiException.badRequest("packageId es requerido cuando baseKind=PACKAGE");
            }
            basePackage = packageRepository.findById(r.packageId())
                    .orElseThrow(() -> ApiException.badRequest("Paquete invalido: " + r.packageId()));
            baseDuration = basePackage.getDurationMin();
            basePrice = basePackage.getPriceCents();
        } else {
            if (r.serviceId() == null) {
                throw ApiException.badRequest("serviceId es requerido cuando baseKind=SERVICE");
            }
            baseService = serviceRepository.findById(r.serviceId())
                    .orElseThrow(() -> ApiException.badRequest("Servicio invalido: " + r.serviceId()));
            if (baseService.getKind() == ServiceKind.ADDON) {
                throw ApiException.badRequest(
                        "El servicio base no puede ser un add-on: " + baseService.getName());
            }
            baseDuration = baseService.getDurationMin();
            basePrice = baseService.getPriceCents();
        }

        // Addons (RF-RSV-05)
        List<CatalogService> addonServices = new ArrayList<>();
        int addonDuration = 0;
        int addonPrice = 0;
        if (r.addonServiceIds() != null) {
            for (Long sid : r.addonServiceIds()) {
                CatalogService s = serviceRepository.findById(sid)
                        .orElseThrow(() -> ApiException.badRequest("Add-on invalido: " + sid));
                addonServices.add(s);
                addonDuration += s.getDurationMin();
                addonPrice += s.getPriceCents();
            }
        }

        // RN-02: endAt = startAt + (duracion base + duracion addons)
        LocalDateTime startAt = r.startAt();
        LocalDateTime endAt = startAt.plusMinutes(baseDuration + addonDuration);

        // RN-09: el rango debe caber dentro del horario de la estacion.
        LocalTime openTime = station.getOpeningTime();
        LocalTime closeTime = station.getClosingTime();
        if (startAt.toLocalTime().isBefore(openTime)
                || endAt.toLocalTime().isAfter(closeTime)
                || !startAt.toLocalDate().equals(endAt.toLocalDate())) {
            throw ApiException.badRequest(
                    "El rango horario queda fuera del turno de la estacion ("
                            + openTime + "–" + closeTime + ")");
        }

        // RN-03: evitar traslapes activos en la misma estacion
        long overlaps = repository.countOverlaps(station.getId(), startAt, endAt, ignoreId);
        if (overlaps > 0) {
            throw ApiException.conflict(
                    "La estación '" + station.getName() + "' ya tiene otra cita en ese horario");
        }

        res.setPet(pet);
        res.setStation(station);
        res.setStylist(stylist);
        res.setBaseKind(r.baseKind());
        res.setBasePackage(basePackage);
        res.setBaseService(baseService);
        res.setStartAt(startAt);
        res.setEndAt(endAt);
        res.setNotes(r.notes());
        res.setTotalCents(basePrice + addonPrice);

        // Sync addons preservando orphanRemoval. Siempre reemplazamos todos:
        // simplifica, no hay historial separado a mantener.
        res.getAddons().clear();
        for (CatalogService s : addonServices) {
            ReservationAddon a = new ReservationAddon();
            a.setReservation(res);
            a.setService(s);
            a.setPriceCents(s.getPriceCents());
            a.setDurationMin(s.getDurationMin());
            res.getAddons().add(a);
        }

        // Para que findByIdFetching pueda materializar el detalle recien creado
        // sin salir del tx (los fetch joins requieren que los managed references
        // existan en la sesion).
        entityManager.flush();
    }

    private String formatCode(Long id) {
        return String.format("RES-%04d", id);
    }
}
