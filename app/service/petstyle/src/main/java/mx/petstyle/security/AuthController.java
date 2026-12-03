package mx.petstyle.security;

import jakarta.validation.Valid;
import mx.petstyle.kernel.ApiException;
import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.modules.user.dto.UserDTO;
import mx.petstyle.modules.user.repository.UserRepository;
import mx.petstyle.modules.user.service.UserService;
import mx.petstyle.security.dto.ChangePasswordRequest;
import mx.petstyle.security.dto.ForgotPasswordRequest;
import mx.petstyle.security.dto.LoginRequest;
import mx.petstyle.security.dto.LoginResponse;
import mx.petstyle.security.dto.ResetPasswordRequest;
import mx.petstyle.security.dto.VerifyResetCodeRequest;
import org.springframework.http.HttpStatus;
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
    private final UserService userService;
    private final UserRepository userRepository;

    public AuthController(AuthService authService,
                          UserService userService,
                          UserRepository userRepository) {
        this.authService = authService;
        this.userService = userService;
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

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse> changePassword(
            @AuthenticationPrincipal UserDetails principal,
            @Valid @RequestBody ChangePasswordRequest body
    ) {
        if (principal == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Sesión requerida.");
        }
        var updated = userService.changeOwnPassword(
                principal.getUsername(), body.currentPassword(), body.newPassword());
        return ResponseEntity.ok(ApiResponse.ok("Contraseña actualizada", UserDTO.from(updated)));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequest body) {
        userService.startPasswordReset(body.email());
        return ResponseEntity.ok(ApiResponse.ok(
                "Si existe una cuenta con ese correo, te enviamos un código de verificación.",
                null));
    }

    @PostMapping("/verify-reset-code")
    public ResponseEntity<ApiResponse> verifyResetCode(@Valid @RequestBody VerifyResetCodeRequest body) {
        userService.verifyResetCode(body.email(), body.code());
        return ResponseEntity.ok(ApiResponse.ok("Código válido. Continúa para establecer una nueva contraseña.", null));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest body) {
        userService.completePasswordReset(body.email(), body.code(), body.newPassword());
        return ResponseEntity.ok(ApiResponse.ok(
                "Contraseña actualizada. Inicia sesión con tus nuevas credenciales.", null));
    }
}
