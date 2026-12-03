package mx.petstyle.modules.notification.channel;

import mx.petstyle.modules.notification.model.NotificationStatus;

/**
 * Lo que devuelve el dispatch de un canal: status final + mensaje de
 * error si fallo (null cuando status es SENT).
 */
public record NotificationResult(
        NotificationStatus status,
        String errorMessage
) {
    public static NotificationResult sent() {
        return new NotificationResult(NotificationStatus.SENT, null);
    }

    public static NotificationResult failed(String reason) {
        return new NotificationResult(NotificationStatus.FAILED, reason);
    }
}
