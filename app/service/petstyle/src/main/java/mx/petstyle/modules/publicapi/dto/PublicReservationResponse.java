package mx.petstyle.modules.publicapi.dto;

import java.time.LocalDateTime;

/**
 * Lo que recibe el tutor despues de enviar la reserva desde la landing.
 * Intencionalmente omite estaciones, estilistas y detalles internos; el
 * equipo los asigna al confirmar.
 */
public record PublicReservationResponse(
        String code,
        LocalDateTime startAt,
        LocalDateTime endAt,
        String serviceName,
        Integer totalCents,
        boolean savedAsClient
) {
}
