package mx.petstyle.modules.user.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.user.model.User;
import mx.petstyle.modules.user.repository.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User findByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApiException.notFound("Usuario no encontrado: " + email));
    }
}
