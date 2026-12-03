package mx.petstyle.modules.reservation.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Entrada de POST /api/reservations/confirm. Si `ids` viene vacio o null
 * se confirman todas las PENDIENTE del dia indicado (RF-RSV-06).
 */
public record ConfirmReservationsRequest(
        LocalDate date,
        List<Long> ids
) {}
