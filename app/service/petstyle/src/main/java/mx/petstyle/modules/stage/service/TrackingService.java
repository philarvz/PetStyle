package mx.petstyle.modules.stage.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.notification.service.NotificationService;
import mx.petstyle.modules.reservation.model.Reservation;
import mx.petstyle.modules.reservation.model.ReservationStatus;
import mx.petstyle.modules.reservation.repository.ReservationRepository;
import mx.petstyle.modules.stage.model.ReservationStage;
import mx.petstyle.modules.stage.model.StageStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Orquesta el flujo de etapas de una reservacion (RN-04). Crea las 3
 * etapas estandar al hacer check-in (Recepcion → Baño → Corte y Secado),
 * avanza en orden y marca el status del Reservation en sincronia
 * (PENDIENTE → EN_CURSO → LISTA → ENTREGADA). Cuando se cierra la ultima
 * etapa, el reservation pasa a LISTA y aparece en la columna final del
 * kanban "Listo para entrega" (que no es una etapa de trabajo).
 */
@Service
public class TrackingService {

    public static final List<String> DEFAULT_STAGES = List.of(
            "Recepcion",
            "Baño",
            "Corte y Secado"
    );

    private final ReservationRepository reservationRepository;
    private final NotificationService notificationService;
    private final mx.petstyle.modules.audit.service.AuditService auditService;

    public TrackingService(ReservationRepository reservationRepository,
                           NotificationService notificationService,
                           mx.petstyle.modules.audit.service.AuditService auditService) {
        this.reservationRepository = reservationRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<Reservation> boardForDay(LocalDate date) {
        return boardForDay(date, null);
    }

    @Transactional(readOnly = true)
    public List<Reservation> boardForDay(LocalDate date, Long stylistIdFilter) {
        LocalDateTime dayStart = date.atStartOfDay();
        LocalDateTime dayEnd = date.plusDays(1).atStartOfDay();
        var items = reservationRepository.findForTrackingBoard(dayStart, dayEnd);
        if (stylistIdFilter == null) {
            return items;
        }
        return items.stream()
                .filter(r -> r.getStylist() != null
                        && stylistIdFilter.equals(r.getStylist().getId()))
                .toList();
    }

    @Transactional
    public Reservation checkIn(Long reservationId) {
        Reservation res = loadForTracking(reservationId);
        if (res.getStatus() == ReservationStatus.ENTREGADA
                || res.getStatus() == ReservationStatus.CANCELADA
                || res.getStatus() == ReservationStatus.NO_SHOW) {
            throw ApiException.badRequest(
                    "No se puede registrar ingreso con status " + res.getStatus());
        }
        if (res.getStages().isEmpty()) {
            createDefaultStages(res);
        }
        // La primera etapa pasa a EN_CURSO si no habia nada en marcha ya.
        ReservationStage first = res.getStages().get(0);
        if (first.getStatus() == StageStatus.PENDIENTE) {
            first.setStatus(StageStatus.EN_CURSO);
            first.setStartedAt(LocalDateTime.now());
        }
        res.setStatus(ReservationStatus.EN_CURSO);
        Reservation stored = reservationRepository.save(res);
        auditService.record("TRACKING_CHECK_IN", "Reservation", stored.getId(),
                "Ingreso registrado " + stored.getCode());
        return stored;
    }

    @Transactional
    public Reservation advance(Long reservationId) {
        Reservation res = loadForTracking(reservationId);
        if (res.getStages().isEmpty()) {
            throw ApiException.badRequest(
                    "La reservación no tiene etapas. Haz check-in primero.");
        }
        List<ReservationStage> stages = sortedStages(res);
        ReservationStage current = stages.stream()
                .filter(s -> s.getStatus() == StageStatus.EN_CURSO)
                .findFirst()
                .orElseThrow(() -> ApiException.badRequest(
                        "No hay etapa en curso para avanzar"));
        current.setStatus(StageStatus.LISTO);
        current.setCompletedAt(LocalDateTime.now());

        int nextIdx = stages.indexOf(current) + 1;
        if (nextIdx < stages.size()) {
            ReservationStage next = stages.get(nextIdx);
            next.setStatus(StageStatus.EN_CURSO);
            next.setStartedAt(LocalDateTime.now());
        } else {
            // La ultima etapa quedo lista -> la reservacion esta lista para entrega.
            res.setStatus(ReservationStatus.LISTA);
        }
        Reservation stored = reservationRepository.save(res);
        auditService.record("TRACKING_STAGE_ADVANCED", "Reservation", stored.getId(),
                "Etapa avanzada " + stored.getCode(),
                java.util.Map.of("stage", current.getName(),
                        "status", stored.getStatus().name()));
        return stored;
    }

    @Transactional
    public Reservation notifyTutor(Long reservationId) {
        Reservation res = loadForTracking(reservationId);
        // RN-06: solo se notifica cuando la reservacion esta LISTA.
        if (res.getStatus() != ReservationStatus.LISTA) {
            throw ApiException.badRequest(
                    "Solo se puede avisar al tutor cuando la reservacion esta LISTA");
        }
        notificationService.notifyReady(res);
        res.setNotifiedAt(LocalDateTime.now());
        Reservation stored = reservationRepository.save(res);
        auditService.record("TRACKING_NOTIFIED", "Reservation", stored.getId(),
                "Tutor avisado para " + stored.getCode());
        return stored;
    }

    @Transactional
    public int notifyAllReady(LocalDate date) {
        LocalDateTime dayStart = date.atStartOfDay();
        LocalDateTime dayEnd = date.plusDays(1).atStartOfDay();
        List<Reservation> ready = reservationRepository.findByStatusForDay(
                ReservationStatus.LISTA, dayStart, dayEnd);
        LocalDateTime now = LocalDateTime.now();
        int count = 0;
        for (Reservation r : ready) {
            if (r.getNotifiedAt() == null) {
                notificationService.notifyReady(r);
                r.setNotifiedAt(now);
                reservationRepository.save(r);
                count++;
            }
        }
        return count;
    }

    @Transactional
    public Reservation deliver(Long reservationId) {
        Reservation res = loadForTracking(reservationId);
        if (res.getStatus() != ReservationStatus.LISTA) {
            throw ApiException.badRequest(
                    "La reservación debe estar LISTA para marcarse como entregada");
        }
        res.setStatus(ReservationStatus.ENTREGADA);
        Reservation stored = reservationRepository.save(res);
        auditService.record("TRACKING_DELIVERED", "Reservation", stored.getId(),
                "Reservación entregada " + stored.getCode());
        return stored;
    }

    @Transactional
    public Reservation updateStageNotes(Long stageId, String notes) {
        // Simple patch de notas de una etapa: lo usa la pagina de detalle (RF-TRD-06).
        var stage = reservationRepository.findStageById(stageId)
                .orElseThrow(() -> ApiException.notFound("Etapa no encontrada: " + stageId));
        stage.setNotes(notes);
        return reservationRepository.save(stage.getReservation());
    }

    private Reservation loadForTracking(Long id) {
        return reservationRepository.findByIdForTracking(id)
                .orElseThrow(() -> ApiException.notFound("Reservación no encontrada: " + id));
    }

    private void createDefaultStages(Reservation res) {
        // Distribuye el tiempo planeado equitativamente entre inicio y fin.
        LocalDateTime start = res.getStartAt();
        LocalDateTime end = res.getEndAt();
        long totalMin = java.time.Duration.between(start, end).toMinutes();
        long slice = Math.max(1, totalMin / DEFAULT_STAGES.size());

        List<ReservationStage> stages = new ArrayList<>();
        for (int i = 0; i < DEFAULT_STAGES.size(); i++) {
            ReservationStage s = new ReservationStage();
            s.setReservation(res);
            s.setPosition(i + 1);
            s.setName(DEFAULT_STAGES.get(i));
            s.setStatus(StageStatus.PENDIENTE);
            s.setPlannedAt(start.plusMinutes(slice * i));
            stages.add(s);
        }
        res.getStages().clear();
        res.getStages().addAll(stages);
    }

    private List<ReservationStage> sortedStages(Reservation res) {
        List<ReservationStage> list = new ArrayList<>(res.getStages());
        list.sort(Comparator.comparingInt(ReservationStage::getPosition));
        return list;
    }
}
