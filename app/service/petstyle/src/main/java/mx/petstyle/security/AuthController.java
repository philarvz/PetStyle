package mx.petstyle.security;

import jakarta.validation.Valid;
import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.modules.user.dto.UserDTO;
import mx.petstyle.modules.user.repository.UserRepository;
import mx.petstyle.security.dto.LoginRequest;
import mx.petstyle.security.dto.LoginResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;

    public AuthController(AuthService authService, UserRepository userRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse> login(@Valid @RequestBody LoginRequest body) {
        LoginResponse data = authService.login(body);
        return ResponseEntity.ok(ApiResponse.ok("Inicio de sesión exitoso", data));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse> me(@AuthenticationPrincipal UserDetails principal,
                                          Authentication authentication) {
        if (principal == null || authentication == null) {
            return ResponseEntity.ok(ApiResponse.ok("Sin sesion", null));
        }
        return userRepository.findByEmailIgnoreCase(principal.getUsername())
                .map(u -> ResponseEntity.ok(ApiResponse.ok("Usuario actual", UserDTO.from(u))))
                .orElseGet(() -> ResponseEntity.ok(ApiResponse.ok("Sin sesion", null)));
    }
}
