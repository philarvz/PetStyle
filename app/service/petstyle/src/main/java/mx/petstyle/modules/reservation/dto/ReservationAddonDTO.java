package mx.petstyle.modules.reservation.dto;

import mx.petstyle.modules.reservation.model.ReservationAddon;

public record ReservationAddonDTO(
        Long id,
        Long serviceId,
        String serviceName,
        Integer priceCents,
        Integer durationMin
) {
    public static ReservationAddonDTO from(ReservationAddon a) {
        return new ReservationAddonDTO(
                a.getId(),
                a.getService().getId(),
                a.getService().getName(),
                a.getPriceCents(),
                a.getDurationMin()
        );
    }
}
