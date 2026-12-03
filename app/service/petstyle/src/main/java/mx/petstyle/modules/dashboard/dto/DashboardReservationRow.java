package mx.petstyle.modules.dashboard.dto;

import mx.petstyle.modules.reservation.model.Reservation;
import mx.petstyle.modules.reservation.model.ReservationBaseKind;
import mx.petstyle.modules.reservation.model.ReservationStatus;
import mx.petstyle.modules.stage.model.StageStatus;

import java.time.LocalDateTime;

/**
 * Fila compacta para la tabla de seguimiento del dashboard. Solo contiene
 * los campos que se pintan en la lista; para el detalle completo se usa el
 * endpoint de tracking.
 */
public record DashboardReservationRow(
        Long id,
        String code,
        String petName,
        String tutorName,
        String stationName,
        String stylistName,
        String baseName,
        LocalDateTime startAt,
        LocalDateTime endAt,
        ReservationStatus status,
        Integer totalCents,
        Integer progressPct,
        String currentStageName
) {
    public static DashboardReservationRow from(Reservation r) {
        var baseName = r.getBaseKind() == ReservationBaseKind.PACKAGE
                ? r.getBasePackage().getName()
                : r.getBaseService().getName();

        boolean stagesLoaded = org.hibernate.Hibernate.isInitialized(r.getStages());
        var stages = stagesLoaded
                ? r.getStages()
                : java.util.List.<mx.petstyle.modules.stage.model.ReservationStage>of();

        Integer progress = null;
        if (!stages.isEmpty()) {
            long done = stages.stream().filter(s -> s.getStatus() == StageStatus.LISTO).count();
            progress = (int) Math.round(100.0 * done / stages.size());
        }

        String currentStageName = stages.stream()
                .filter(s -> s.getStatus() == StageStatus.EN_CURSO)
                .findFirst()
                .map(s -> s.getName())
                .orElse(null);

        return new DashboardReservationRow(
                r.getId(),
                r.getCode(),
                r.getPet().getName(),
                r.getPet().getTutor().getName(),
                r.getStation().getName(),
                r.getStylist().getName(),
                baseName,
                r.getStartAt(),
                r.getEndAt(),
                r.getStatus(),
                r.getTotalCents(),
                progress,
                currentStageName
        );
    }
}
