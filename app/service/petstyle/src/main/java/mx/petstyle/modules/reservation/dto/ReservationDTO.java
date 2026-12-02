package mx.petstyle.modules.reservation.dto;

import mx.petstyle.modules.reservation.model.Reservation;
import mx.petstyle.modules.reservation.model.ReservationBaseKind;
import mx.petstyle.modules.reservation.model.ReservationStatus;
import mx.petstyle.modules.stage.dto.StageDTO;
import mx.petstyle.modules.stage.model.StageStatus;

import java.time.LocalDateTime;
import java.util.List;

public record ReservationDTO(
        Long id,
        String code,
        Long petId,
        String petName,
        String petBreed,
        Long tutorId,
        String tutorName,
        Long stationId,
        String stationName,
        Long stylistId,
        String stylistName,
        ReservationBaseKind baseKind,
        Long baseId,
        String baseName,
        Integer basePriceCents,
        Integer baseDurationMin,
        LocalDateTime startAt,
        LocalDateTime endAt,
        ReservationStatus status,
        Integer totalCents,
        Integer totalDurationMin,
        String notes,
        List<ReservationAddonDTO> addons,
        List<StageDTO> stages,
        StageDTO currentStage,
        Integer progressPct,
        LocalDateTime notifiedAt
) {
    public static ReservationDTO from(Reservation r) {
        var baseName = r.getBaseKind() == ReservationBaseKind.PACKAGE
                ? r.getBasePackage().getName()
                : r.getBaseService().getName();
        var baseId = r.getBaseKind() == ReservationBaseKind.PACKAGE
                ? r.getBasePackage().getId()
                : r.getBaseService().getId();
        var basePrice = r.getBaseKind() == ReservationBaseKind.PACKAGE
                ? r.getBasePackage().getPriceCents()
                : r.getBaseService().getPriceCents();
        var baseDuration = r.getBaseKind() == ReservationBaseKind.PACKAGE
                ? r.getBasePackage().getDurationMin()
                : r.getBaseService().getDurationMin();
        // Las colecciones pueden venir no-inicializadas segun el fetch del query
        // (p. ej. el tablero carga stages pero no addons). Fuera del tx la carga
        // perezosa falla, asi que tratamos la ausencia como lista vacia.
        boolean addonsLoaded = org.hibernate.Hibernate.isInitialized(r.getAddons());
        var addonModels = addonsLoaded
                ? r.getAddons()
                : java.util.List.<mx.petstyle.modules.reservation.model.ReservationAddon>of();
        int addonMin = addonModels.stream().mapToInt(a -> a.getDurationMin()).sum();

        boolean stagesLoaded = org.hibernate.Hibernate.isInitialized(r.getStages());
        var stageModels = stagesLoaded ? r.getStages() : java.util.List.<mx.petstyle.modules.stage.model.ReservationStage>of();
        var stages = stageModels.stream().map(StageDTO::from).toList();

        StageDTO current = stageModels.stream()
                .filter(s -> s.getStatus() == StageStatus.EN_CURSO)
                .findFirst()
                .map(StageDTO::from)
                .orElse(null);

        Integer progress = null;
        if (!stageModels.isEmpty()) {
            long done = stageModels.stream().filter(s -> s.getStatus() == StageStatus.LISTO).count();
            progress = (int) Math.round(100.0 * done / stageModels.size());
        }

        return new ReservationDTO(
                r.getId(),
                r.getCode(),
                r.getPet().getId(),
                r.getPet().getName(),
                r.getPet().getBreed(),
                r.getPet().getTutor().getId(),
                r.getPet().getTutor().getName(),
                r.getStation().getId(),
                r.getStation().getName(),
                r.getStylist().getId(),
                r.getStylist().getName(),
                r.getBaseKind(),
                baseId,
                baseName,
                basePrice,
                baseDuration,
                r.getStartAt(),
                r.getEndAt(),
                r.getStatus(),
                r.getTotalCents(),
                baseDuration + addonMin,
                r.getNotes(),
                addonModels.stream().map(ReservationAddonDTO::from).toList(),
                stages,
                current,
                progress,
                r.getNotifiedAt()
        );
    }
}
