package mx.petstyle.modules.notification.model;

/**
 * Resultado del intento de envio. SKIPPED se usa cuando no hay datos
 * de contacto para ningun canal.
 */
public enum NotificationStatus {
    SENT,
    FAILED,
    SKIPPED
}
