package mx.petstyle.kernel.email;

public record EmailMessage(
        String to,
        String subject,
        String htmlBody
) {
}
