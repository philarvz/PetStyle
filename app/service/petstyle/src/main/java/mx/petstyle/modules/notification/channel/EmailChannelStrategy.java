package mx.petstyle.modules.notification.channel;

import mx.petstyle.modules.notification.model.NotificationChannel;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Entrega por correo. Por ahora solo loguea el mensaje y marca SENT
 * para no acoplar la build a un SMTP real. Para produccion se cambia
 * la implementacion por JavaMailSender o por el SDK de SES sin tocar
 * ningun caller.
 */
@Component
public class EmailChannelStrategy implements NotificationChannelStrategy {

    private static final Logger log = LoggerFactory.getLogger(EmailChannelStrategy.class);

    @Override
    public NotificationChannel channel() {
        return NotificationChannel.EMAIL;
    }

    @Override
    public NotificationResult dispatch(NotificationRequest request) {
        log.info("[email] enviar a {} | asunto='{}' | reservacion={}",
                request.target(), request.subject(), request.reservation().getCode());
        log.debug("[email] cuerpo: {}", request.body());
        return NotificationResult.sent();
    }
}
