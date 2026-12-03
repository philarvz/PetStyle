package mx.petstyle.modules.notification.model;

/**
 * Canal por el que se envia un aviso. EMAIL es el default cuando el
 * tutor tiene correo; WHATSAPP se usa si solo hay telefono registrado.
 */
public enum NotificationChannel {
    EMAIL,
    WHATSAPP
}
