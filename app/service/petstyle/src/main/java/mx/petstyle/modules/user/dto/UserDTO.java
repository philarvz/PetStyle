package mx.petstyle.modules.user.dto;

import mx.petstyle.modules.user.model.Role;
import mx.petstyle.modules.user.model.User;

/**
 * Representacion publica de un usuario. Nunca incluye el password hash.
 */
public record UserDTO(
        Long id,
        String name,
        String email,
        Role role,
        String avatarUrl,
        boolean active,
        boolean mustChangePassword
) {
    public static UserDTO from(User u) {
        return new UserDTO(
                u.getId(),
                u.getName(),
                u.getEmail(),
                u.getRole(),
                u.getAvatarUrl(),
                u.isActive(),
                u.isMustChangePassword()
        );
    }
}
