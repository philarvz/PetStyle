package mx.petstyle.modules.notification.channel;

import mx.petstyle.modules.reservation.model.Reservation;
import mx.petstyle.modules.tutor.model.Tutor;

/**
 * Datos ya resueltos que el canal necesita para enviar un aviso.
 * No lleva channel porque el canal mismo es quien lo procesa.
 */
public record NotificationRequest(
        Reservation reservation,
        Tutor tutor,
        String target,
        String subject,
        String body
) {
}
