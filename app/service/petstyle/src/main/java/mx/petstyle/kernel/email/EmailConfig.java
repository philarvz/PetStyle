package mx.petstyle.kernel.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Elige el EmailSender efectivo. Si petstyle.email.brevo.api-key y
 * from-email estan configurados, usa BrevoEmailSender. Si no, cae al
 * FileSystemEmailSender para que el flujo de "dar de alta un empleado"
 * siga funcionando en desarrollo sin red/SMTP.
 */
@Configuration
@EnableConfigurationProperties(EmailProperties.class)
public class EmailConfig {

    private static final Logger log = LoggerFactory.getLogger(EmailConfig.class);

    @Bean
    public EmailSender emailSender(EmailProperties props) {
        var brevo = props.brevo();
        if (brevo != null && brevo.isConfigured()) {
            log.info("[email] usando BrevoEmailSender (from={})", brevo.fromEmail());
            return new BrevoEmailSender(brevo);
        }
        String outbox = props.outbox() != null && !props.outbox().isBlank()
                ? props.outbox()
                : "/tmp/petstyle-emails";
        log.info("[email] Brevo no configurado, usando FileSystemEmailSender (outbox={})", outbox);
        return new FileSystemEmailSender(outbox);
    }
}
