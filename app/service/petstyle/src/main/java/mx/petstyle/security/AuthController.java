package mx.petstyle.security;

import mx.petstyle.kernel.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Esqueleto del controlador de autenticacion.
 * La logica real se implementa en la Fase 2, conectada con UserService.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final JwtService jwtService;

    public AuthController(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    public record LoginRequest(String email, String password) {}

    @PostMapping("/login")
    public ResponseEntity<ApiResponse> login(@RequestBody LoginRequest body) {
        // TODO Fase 2: validar credenciales contra la BD.
        String accessToken = jwtService.generateAccessToken(
                body.email(),
                Map.of("role", "STUB")
        );
        String refreshToken = jwtService.generateRefreshToken(body.email());
        return ResponseEntity.ok(ApiResponse.ok("Login (stub) exitoso",
                Map.of("accessToken", accessToken, "refreshToken", refreshToken)));
    }
}
