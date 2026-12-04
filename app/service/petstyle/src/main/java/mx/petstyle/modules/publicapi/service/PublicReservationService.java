package mx.petstyle.modules.publicapi.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.audit.service.AuditService;
import mx.petstyle.modules.catalog.model.CatalogService;
import mx.petstyle.modules.catalog.model.ServiceKind;
import mx.petstyle.modules.catalog.model.ServiceStatus;
import mx.petstyle.modules.catalog.repository.CatalogServiceRepository;
import mx.petstyle.modules.pet.model.Pet;
import mx.petstyle.modules.pet.model.PetSpecies;
import mx.petstyle.modules.pet.repository.PetRepository;
import mx.petstyle.modules.publicapi.dto.PublicReservationRequest;
import mx.petstyle.modules.publicapi.dto.PublicReservationResponse;
import mx.petstyle.modules.reservation.model.Reservation;
import mx.petstyle.modules.reservation.model.ReservationBaseKind;
import mx.petstyle.modules.reservation.model.ReservationStatus;
import mx.petstyle.modules.reservation.repository.ReservationRepository;
import mx.petstyle.modules.station.model.Station;
import mx.petstyle.modules.station.repository.StationRepository;
import mx.petstyle.modules.stylist.model.Stylist;
import mx.petstyle.modules.stylist.repository.StylistRepository;
import mx.petstyle.modules.tutor.model.Tutor;
import mx.petstyle.modules.tutor.repository.TutorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

/**
 * Orquesta la reserva creada desde la landing publica. El tutor no es
 * un usuario del sistema; si marco 'guardarme como cliente' se persiste
 * como Tutor regular, si no, se guarda con guest=true para que no
 * aparezca en el directorio.
 *
 * El servicio tambien se encarga de:
 *   - elegir la primera estacion activa disponible en el rango pedido,
 *   - heredar el estilista default de esa estacion (o el primero activo
 *     si la estacion no tiene asignado).
 * El equipo puede reasignar al confirmar desde /reservaciones.
 */
@Service
public class PublicReservationService {

    private final TutorRepository tutorRepository;
    private final PetRepository petRepository;
    private final CatalogServiceRepository serviceRepository;
    private final StationRepository stationRepository;
    private final StylistRepository stylistRepository;
    private final ReservationRepository reservationRepository;
    private final AuditService auditService;

    public PublicReservationService(TutorRepository tutorRepository,
                                    PetRepository petRepository,
                                    CatalogServiceRepository serviceRepository,
                                    StationRepository stationRepository,
                                    StylistRepository stylistRepository,
                                    ReservationRepository reservationRepository,
                                    AuditService auditService) {
        this.tutorRepository = tutorRepository;
        this.petRepository = petRepository;
        this.serviceRepository = serviceRepository;
        this.stationRepository = stationRepository;
        this.stylistRepository = stylistRepository;
        this.reservationRepository = reservationRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<CatalogService> publicServices() {
        return serviceRepository.findAll().stream()
                .filter(s -> s.getKind() != ServiceKind.ADDON)
                .filter(s -> s.getStatus() != ServiceStatus.INACTIVE)
                .toList();
    }

    @Transactional
    public PublicReservationResponse create(PublicReservationRequest r) {
        CatalogService service = serviceRepository.findById(r.serviceId())
                .orElseThrow(() -> ApiException.badRequest("Servicio invalido"));
        if (service.getKind() == ServiceKind.ADDON
                || service.getStatus() == ServiceStatus.INACTIVE) {
            throw ApiException.badRequest("Ese servicio no esta disponible para reservar");
        }

        LocalDateTime startAt = r.startAt();
        LocalDateTime endAt = startAt.plusMinutes(service.getDurationMin());

        if (startAt.isBefore(LocalDateTime.now())) {
            throw ApiException.badRequest("La fecha y hora elegidas ya pasaron");
        }
        if (!startAt.toLocalDate().equals(endAt.toLocalDate())) {
            throw ApiException.badRequest("El servicio no cabe en ese horario");
        }

        // Elige la primera estacion activa que tenga disponibilidad y cuyo
        // horario de apertura cubra el rango pedido.
        Station station = stationRepository.findActiveOrdered().stream()
                .filter(s -> fitsInShift(s, startAt.toLocalTime(), endAt.toLocalTime()))
                .filter(s -> reservationRepository.countOverlaps(s.getId(), startAt, endAt, null) == 0)
                .findFirst()
                .orElseThrow(() -> ApiException.conflict(
                        "No hay cupo en ese horario. Elige otro dia u otra hora."));

        Stylist stylist = station.getDefaultStylist();
        if (stylist == null || !stylist.isActive()) {
            stylist = stylistRepository.findByActiveTrueOrderByNameAsc().stream()
                    .findFirst()
                    .orElseThrow(() -> ApiException.conflict(
                            "No hay estilistas activos. Intenta mas tarde."));
        }

        Tutor tutor = resolveTutor(r);
        Pet pet = resolvePet(tutor, r);

        Reservation res = new Reservation();
        res.setPet(pet);
        res.setStation(station);
        res.setStylist(stylist);
        res.setBaseKind(ReservationBaseKind.SERVICE);
        res.setBaseService(service);
        res.setStartAt(startAt);
        res.setEndAt(endAt);
        res.setStatus(ReservationStatus.PENDIENTE);
        res.setTotalCents(service.getPriceCents());
        res.setNotes(r.notes());

        Reservation saved = reservationRepository.saveAndFlush(res);
        saved.setCode(String.format("RES-%04d", saved.getId()));
        Reservation stored = reservationRepository.save(saved);

        auditService.record(
                "PUBLIC_RESERVATION_CREATED",
                "Reservation",
                stored.getId(),
                "Reserva publica " + stored.getCode()
                        + (r.saveAsClient() ? " (guardado como cliente)" : " (guest)"),
                java.util.Map.of(
                        "tutor", tutor.getName(),
                        "phone", String.valueOf(tutor.getPhone()),
                        "savedAsClient", String.valueOf(r.saveAsClient())));

        return new PublicReservationResponse(
                stored.getCode(),
                stored.getStartAt(),
                stored.getEndAt(),
                service.getName(),
                stored.getTotalCents(),
                r.saveAsClient());
    }

    // --------------------------------------------------------------
    //  Helpers
    // --------------------------------------------------------------

    private Tutor resolveTutor(PublicReservationRequest r) {
        if (r.saveAsClient()) {
            // Dedup: si ya existe por telefono (o correo) lo reutilizamos y
            // "promovemos" a cliente real si estaba como guest.
            Optional<Tutor> existing = tutorRepository.findFirstByPhone(r.phone().trim());
            if (existing.isEmpty() && r.email() != null && !r.email().isBlank()) {
                existing = tutorRepository.findFirstByEmailIgnoreCase(r.email().trim());
            }
            if (existing.isPresent()) {
                Tutor t = existing.get();
                t.setName(r.tutorName().trim());
                if (r.email() != null && !r.email().isBlank()) t.setEmail(r.email().trim());
                t.setGuest(false);
                return tutorRepository.save(t);
            }
        }
        Tutor t = new Tutor();
        t.setName(r.tutorName().trim());
        t.setPhone(r.phone().trim());
        if (r.email() != null && !r.email().isBlank()) t.setEmail(r.email().trim());
        t.setGuest(!r.saveAsClient());
        return tutorRepository.save(t);
    }

    private Pet resolvePet(Tutor tutor, PublicReservationRequest r) {
        if (r.saveAsClient() && tutor.getId() != null) {
            // Reutiliza una mascota del tutor si coincide el nombre.
            Optional<Pet> match = tutor.getPets().stream()
                    .filter(p -> p.getName().equalsIgnoreCase(r.petName().trim()))
                    .findFirst();
            if (match.isPresent()) return match.get();
        }
        Pet pet = new Pet();
        pet.setTutor(tutor);
        pet.setName(r.petName().trim());
        pet.setSpecies(r.species() != null ? r.species() : PetSpecies.DOG);
        if (r.breed() != null && !r.breed().isBlank()) pet.setBreed(r.breed().trim());
        return petRepository.save(pet);
    }

    private boolean fitsInShift(Station s, LocalTime start, LocalTime end) {
        return !start.isBefore(s.getOpeningTime()) && !end.isAfter(s.getClosingTime());
    }
}
