package mx.petstyle.kernel;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

/**
 * Genera contrasenas temporales con prefijo "petstyle-" para que sean
 * reconocibles como auto-generadas. El sufijo es aleatorio de 8
 * caracteres usando un alfabeto sin ambiguedades (no 0/O, 1/l/I).
 */
@Component
public class PasswordGenerator {

    private static final String ALPHABET =
            "abcdefghjkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private static final int SUFFIX_LENGTH = 8;
    private static final String PREFIX = "petstyle-";

    private final SecureRandom random = new SecureRandom();

    public String generate() {
        StringBuilder sb = new StringBuilder(PREFIX.length() + SUFFIX_LENGTH);
        sb.append(PREFIX);
        for (int i = 0; i < SUFFIX_LENGTH; i++) {
            sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }

    /**
     * Codigo numerico corto para flujos de verificacion (OTP). 6 digitos.
     */
    public String generateVerificationCode() {
        return String.format("%06d", random.nextInt(1_000_000));
    }
}
