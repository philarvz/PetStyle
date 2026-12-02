package mx.petstyle.modules.reservation.dto;

import mx.petstyle.modules.reservation.model.Reservation;
import mx.petstyle.modules.reservation.model.ReservationBaseKind;
import mx.petstyle.modules.reservation.model.ReservationStatus;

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
        List<ReservationAddonDTO> addons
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
        int addonMin = r.getAddons().stream().mapToInt(a -> a.getDurationMin()).sum();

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
                r.getAddons().stream().map(ReservationAddonDTO::from).toList()
        );
    }
}
