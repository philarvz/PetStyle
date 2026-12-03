package mx.petstyle.modules.user.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.kernel.PasswordGenerator;
import mx.petstyle.kernel.email.EmailMessage;
import mx.petstyle.kernel.email.EmailSender;
import mx.petstyle.kernel.email.EmailTemplates;
import mx.petstyle.modules.user.model.Role;
import mx.petstyle.modules.user.model.User;
import mx.petstyle.modules.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class UserService {

    private static final java.util.Map<Role, String> ROLE_LABEL = java.util.Map.of(
            Role.ADMIN, "Administrador",
            Role.ESTILISTA_LIDER, "Estilista líder",
            Role.ESTILISTA, "Estilista",
            Role.RECEPCION, "Recepción"
    );

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordGenerator passwordGenerator;
    private final EmailSender emailSender;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       PasswordGenerator passwordGenerator,
                       EmailSender emailSender) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.passwordGenerator = passwordGenerator;
        this.emailSender = emailSender;
    }

    public User findByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApiException.notFound("Usuario no encontrado: " + email));
    }

    /**
     * Crea un usuario para un miembro del equipo. La contrasena se
     * genera automaticamente (petstyle-xxxxxxxx) y se marca para que la
     * cambie en su primer inicio de sesion. Dispara el correo de
     * bienvenida con las credenciales.
     */
    @Transactional
    public CreatedAccount createEmployeeAccount(String name, String email, Role role) {
        if (email == null || email.isBlank()) {
            throw ApiException.badRequest("El correo es obligatorio para crear una cuenta.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.badRequest("Ya existe una cuenta con el correo " + email);
        }
        Role effectiveRole = role != null ? role : Role.ESTILISTA;
        String tempPassword = passwordGenerator.generate();

        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(tempPassword));
        u.setRole(effectiveRole);
        u.setActive(true);
        u.setMustChangePassword(true);
        User saved = userRepository.save(u);

        emailSender.send(new EmailMessage(
                email,
                "Bienvenido a PetStyle · tus credenciales de acceso",
                EmailTemplates.welcomeBody(
                        name,
                        email,
                        tempPassword,
                        ROLE_LABEL.getOrDefault(effectiveRole, effectiveRole.name()))
        ));

        return new CreatedAccount(saved, tempPassword);
    }

    /**
     * Cambio de contrasena iniciado por el usuario autenticado.
     * Valida la contrasena actual y limpia el flag de primer login.
     */
    @Transactional
    public User changeOwnPassword(String email, String currentPassword, String newPassword) {
        validateNewPassword(newPassword);
        User u = findByEmail(email);
        if (!passwordEncoder.matches(currentPassword, u.getPasswordHash())) {
            throw ApiException.badRequest("La contraseña actual no coincide.");
        }
        if (passwordEncoder.matches(newPassword, u.getPasswordHash())) {
            throw ApiException.badRequest("La nueva contraseña debe ser distinta a la actual.");
        }
        u.setPasswordHash(passwordEncoder.encode(newPassword));
        u.setMustChangePassword(false);
        return userRepository.save(u);
    }

    /**
     * Genera un codigo de 6 digitos valido por 15 minutos y lo envia
     * al correo del usuario. Si el correo no existe, no se levanta
     * excepcion (evita leak) — se devuelve silenciosamente.
     */
    @Transactional
    public void startPasswordReset(String email) {
        var userOpt = userRepository.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) {
            return;
        }
        User u = userOpt.get();
        String code = passwordGenerator.generateVerificationCode();
        u.setPasswordResetCode(code);
        u.setPasswordResetExpiresAt(LocalDateTime.now().plusMinutes(15));
        userRepository.save(u);

        emailSender.send(new EmailMessage(
                u.getEmail(),
                "Código de verificación · PetStyle",
                EmailTemplates.resetCodeBody(u.getName(), code)
        ));
    }

    /**
     * Verifica el codigo y devuelve el usuario si es valido. No limpia
     * los campos aun; eso lo hace {@link #completePasswordReset}.
     */
    @Transactional(readOnly = true)
    public User verifyResetCode(String email, String code) {
        User u = findResetCandidate(email);
        if (u.getPasswordResetCode() == null
                || !u.getPasswordResetCode().equals(code)) {
            throw ApiException.badRequest("El código es incorrecto.");
        }
        if (u.getPasswordResetExpiresAt() == null
                || u.getPasswordResetExpiresAt().isBefore(LocalDateTime.now())) {
            throw ApiException.badRequest("El código ha expirado. Solicita uno nuevo.");
        }
        return u;
    }

    @Transactional
    public User completePasswordReset(String email, String code, String newPassword) {
        validateNewPassword(newPassword);
        User u = verifyResetCode(email, code);
        u.setPasswordHash(passwordEncoder.encode(newPassword));
        u.setMustChangePassword(false);
        u.setPasswordResetCode(null);
        u.setPasswordResetExpiresAt(null);
        return userRepository.save(u);
    }

    /**
     * Cambia el correo de un usuario existente (lo invoca el admin al
     * editar al miembro del equipo). Valida unicidad contra el resto de
     * usuarios. No manda correo — el admin ya sabe cual puso.
     */
    @Transactional
    public User changeEmail(Long userId, String newEmail) {
        if (newEmail == null || newEmail.isBlank()) {
            throw ApiException.badRequest("El correo no puede estar vacío.");
        }
        String normalized = newEmail.trim();
        User u = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("Usuario no encontrado: " + userId));
        if (normalized.equalsIgnoreCase(u.getEmail())) {
            return u;
        }
        userRepository.findByEmailIgnoreCase(normalized).ifPresent(other -> {
            if (!other.getId().equals(userId)) {
                throw ApiException.badRequest("Ya existe una cuenta con el correo " + normalized);
            }
        });
        u.setEmail(normalized);
        return userRepository.save(u);
    }

    @Transactional
    public User resetPasswordByAdmin(Long userId, String rawPassword) {
        validateNewPassword(rawPassword);
        User u = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("Usuario no encontrado: " + userId));
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setMustChangePassword(true);
        return userRepository.save(u);
    }

    /**
     * Genera una contrasena, la aplica y notifica al usuario por correo.
     * No devuelve la contrasena al llamante: el admin no debe verla.
     */
    @Transactional
    public void resetAndNotifyByAdmin(Long userId) {
        String rawPassword = passwordGenerator.generate();
        User u = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("Usuario no encontrado: " + userId));
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setMustChangePassword(true);
        User saved = userRepository.save(u);
        emailSender.send(new EmailMessage(
                saved.getEmail(),
                "Tu contraseña de PetStyle fue restablecida",
                EmailTemplates.welcomeBody(
                        saved.getName(),
                        saved.getEmail(),
                        rawPassword,
                        ROLE_LABEL.getOrDefault(saved.getRole(), saved.getRole().name()))
        ));
    }

    private User findResetCandidate(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApiException.badRequest("El código es incorrecto."));
    }

    private void validateNewPassword(String pwd) {
        if (pwd == null || pwd.length() < 8) {
            throw ApiException.badRequest("La contraseña debe tener al menos 8 caracteres.");
        }
    }
}
