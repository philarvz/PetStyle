package mx.petstyle.kernel.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;

/**
 * Implementacion de EmailSender para desarrollo: escribe cada correo
 * como HTML dentro de un directorio local (por defecto /tmp/petstyle-emails/)
 * y ademas loguea el asunto/destinatario. Pensado para abrir los HTML
 * en el navegador sin SMTP configurado.
 *
 * La seleccion entre este y BrevoEmailSender la hace EmailConfig segun
 * la propiedad petstyle.email.brevo.api-key.
 */
public class FileSystemEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(FileSystemEmailSender.class);

    private final Path outbox;

    public FileSystemEmailSender(String outboxPath) {
        this.outbox = Path.of(outboxPath);
    }

    @Override
    public void send(EmailMessage message) {
        try {
            Files.createDirectories(outbox);
            String safeTo = message.to().replaceAll("[^A-Za-z0-9._-]", "_");
            String file = Instant.now().toEpochMilli() + "-" + safeTo + ".html";
            Path dest = outbox.resolve(file);
            Files.writeString(dest, message.htmlBody());
            log.info("[email] despachado para={} asunto='{}' archivo={}",
                    message.to(), message.subject(), dest);
        } catch (Exception ex) {
            log.warn("[email] no se pudo escribir el correo a disco para={} asunto='{}'",
                    message.to(), message.subject(), ex);
        }
    }
}
