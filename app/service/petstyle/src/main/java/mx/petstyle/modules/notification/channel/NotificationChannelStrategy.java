package mx.petstyle.modules.notification.channel;

import mx.petstyle.modules.notification.model.NotificationChannel;

/**
 * Strategy del envio por canal. Cada bean que implementa esta interfaz
 * declara su canal (EMAIL, WHATSAPP, ...) y se encarga de la entrega.
 * El NotificationService elige la implementacion segun el canal del
 * tutor; si no hay bean registrado para ese canal el envio queda como
 * FAILED con un mensaje claro.
 */
public interface NotificationChannelStrategy {

    NotificationChannel channel();

    NotificationResult dispatch(NotificationRequest request);
}
