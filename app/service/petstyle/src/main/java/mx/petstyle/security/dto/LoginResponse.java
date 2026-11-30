package mx.petstyle.security.dto;

import mx.petstyle.modules.user.dto.UserDTO;

public record LoginResponse(
        String accessToken,
        String refreshToken,
        UserDTO user
) {}
