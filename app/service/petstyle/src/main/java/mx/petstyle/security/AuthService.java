package mx.petstyle.security;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.audit.service.AuditService;
import mx.petstyle.modules.stylist.repository.StylistRepository;
import mx.petstyle.modules.user.dto.UserDTO;
import mx.petstyle.modules.user.model.User;
import mx.petstyle.modules.user.service.UserService;
import mx.petstyle.security.dto.LoginRequest;
import mx.petstyle.security.dto.LoginResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserService userService;
    private final JwtService jwtService;
    private final AuditService auditService;
    private final StylistRepository stylistRepository;

    public AuthService(AuthenticationManager authenticationManager,
                       UserService userService,
                       JwtService jwtService,
                       AuditService auditService,
                       StylistRepository stylistRepository) {
        this.authenticationManager = authenticationManager;
        this.userService = userService;
        this.jwtService = jwtService;
        this.auditService = auditService;
        this.stylistRepository = stylistRepository;
    }

    public LoginResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.email(), request.password())
            );
        } catch (DisabledException e) {
            auditService.record("AUTH_LOGIN_DENIED", "User", null,
                    "Login denegado: usuario inactivo", null, request.email());
            throw new ApiException(HttpStatus.FORBIDDEN, "Usuario inactivo");
        } catch (BadCredentialsException e) {
            auditService.record("AUTH_LOGIN_FAILED", "User", null,
                    "Credenciales inválidas", null, request.email());
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas");
        }

        User user = userService.findByEmail(request.email());

        String accessToken = jwtService.generateAccessToken(
                user.getEmail(),
                Map.of("role", user.getRole().name(), "name", user.getName())
        );
        String refreshToken = jwtService.generateRefreshToken(user.getEmail());

        auditService.record("AUTH_LOGIN", "User", user.getId(),
                "Sesión iniciada", null, user.getEmail());

        Long stylistId = stylistRepository.findByUserEmail(user.getEmail())
                .map(s -> s.getId())
                .orElse(null);
        return new LoginResponse(accessToken, refreshToken, UserDTO.from(user, stylistId));
    }
}
