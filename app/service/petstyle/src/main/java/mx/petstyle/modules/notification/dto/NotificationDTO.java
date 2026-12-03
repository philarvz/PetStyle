package mx.petstyle.modules.notification.dto;

import mx.petstyle.modules.notification.model.Notification;
import mx.petstyle.modules.notification.model.NotificationChannel;
import mx.petstyle.modules.notification.model.NotificationStatus;

import java.time.LocalDateTime;

public record NotificationDTO(
        Long id,
        Long reservationId,
        String reservationCode,
        Long tutorId,
        String tutorName,
        NotificationChannel channel,
        NotificationStatus status,
        String target,
        String subject,
        String body,
        String errorMessage,
        LocalDateTime sentAt
) {
    public static NotificationDTO from(Notification n) {
        return new NotificationDTO(
                n.getId(),
                n.getReservation().getId(),
                n.getReservation().getCode(),
                n.getTutor().getId(),
                n.getTutor().getName(),
                n.getChannel(),
                n.getStatus(),
                n.getTarget(),
                n.getSubject(),
                n.getBody(),
                n.getErrorMessage(),
                n.getSentAt()
        );
    }
}
