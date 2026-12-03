package mx.petstyle.modules.user.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.user.model.Role;
import mx.petstyle.modules.user.model.User;
import mx.petstyle.modules.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public User findByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApiException.notFound("Usuario no encontrado: " + email));
    }

    @Transactional
    public User createEmployeeAccount(String name, String email, String rawPassword, Role role) {
        if (email == null || email.isBlank()) {
            throw ApiException.badRequest("El correo es obligatorio para crear una cuenta.");
        }
        if (rawPassword == null || rawPassword.length() < 6) {
            throw ApiException.badRequest("La contraseña debe tener al menos 6 caracteres.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.badRequest("Ya existe una cuenta con el correo " + email);
        }
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setRole(role != null ? role : Role.ESTILISTA);
        u.setActive(true);
        return userRepository.save(u);
    }

    @Transactional
    public User resetPassword(Long userId, String rawPassword) {
        if (rawPassword == null || rawPassword.length() < 6) {
            throw ApiException.badRequest("La contraseña debe tener al menos 6 caracteres.");
        }
        User u = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("Usuario no encontrado: " + userId));
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        return userRepository.save(u);
    }
}
