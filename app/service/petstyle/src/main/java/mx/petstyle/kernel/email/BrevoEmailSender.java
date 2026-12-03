package mx.petstyle.kernel.email;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * EmailSender que despacha por la API transaccional de Brevo
 * (api.brevo.com/v3/smtp/email). No usa un SDK — solo la HTTP API,
 * para no arrastrar dependencias extras.
 *
 * Los errores se loguean pero no se propagan: el alta de un empleado
 * no debe tumbarse porque el correo falló. El admin puede reenviar
 * las credenciales desde la UI si hace falta.
 */
public class BrevoEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(BrevoEmailSender.class);
    private static final String ENDPOINT = "https://api.brevo.com/v3/smtp/email";

    private final EmailProperties.Brevo config;
    private final HttpClient http;
    private final ObjectMapper mapper;

    public BrevoEmailSender(EmailProperties.Brevo config) {
        this.config = config;
        this.http = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
        this.mapper = new ObjectMapper();
    }

    @Override
    public void send(EmailMessage message) {
        try {
            Map<String, Object> body = Map.of(
                    "sender", Map.of(
                            "email", config.fromEmail(),
                            "name", config.fromName() != null ? config.fromName() : "PetStyle"
                    ),
                    "to", List.of(Map.of("email", message.to())),
                    "subject", message.subject(),
                    "htmlContent", message.htmlBody()
            );
            String json = mapper.writeValueAsString(body);

            HttpRequest req = HttpRequest.newBuilder(URI.create(ENDPOINT))
                    .header("accept", "application/json")
                    .header("content-type", "application/json")
                    .header("api-key", config.apiKey())
                    .timeout(Duration.ofSeconds(15))
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() >= 200 && res.statusCode() < 300) {
                log.info("[brevo] correo enviado para={} asunto='{}'",
                        message.to(), message.subject());
            } else {
                log.warn("[brevo] fallo HTTP {} para={} asunto='{}' body={}",
                        res.statusCode(), message.to(), message.subject(), res.body());
            }
        } catch (Exception ex) {
            log.warn("[brevo] no se pudo enviar el correo para={} asunto='{}'",
                    message.to(), message.subject(), ex);
        }
    }
}
