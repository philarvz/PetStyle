package mx.petstyle.modules.notification.channel;

import mx.petstyle.modules.notification.model.NotificationChannel;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Entrega por WhatsApp Business. Stub: loguea y marca SENT. El
 * contrato real (Twilio, Meta Cloud API, etc.) se conecta aqui sin
 * cambiar el service ni el controller.
 */
@Component
public class WhatsAppChannelStrategy implements NotificationChannelStrategy {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppChannelStrategy.class);

    @Override
    public NotificationChannel channel() {
        return NotificationChannel.WHATSAPP;
    }

    @Override
    public NotificationResult dispatch(NotificationRequest request) {
        log.info("[whatsapp] enviar a {} | reservacion={} | mensaje='{}'",
                request.target(), request.reservation().getCode(), request.body());
        return NotificationResult.sent();
    }
}
