package mx.petstyle.kernel.email;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Config del envio de correos. Brevo (sendinblue) es el proveedor
 * principal; si no hay api-key se usa el FileSystemEmailSender como
 * fallback de desarrollo. Ver application.properties para los defaults.
 */
@ConfigurationProperties(prefix = "petstyle.email")
public record EmailProperties(
        String outbox,
        Brevo brevo
) {
    public record Brevo(
            String apiKey,
            String fromEmail,
            String fromName
    ) {
        public boolean isConfigured() {
            return apiKey != null && !apiKey.isBlank()
                    && fromEmail != null && !fromEmail.isBlank();
        }
    }
}
