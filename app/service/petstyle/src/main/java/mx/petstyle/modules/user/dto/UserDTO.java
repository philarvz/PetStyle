package mx.petstyle.modules.user.dto;

import mx.petstyle.modules.user.model.Role;
import mx.petstyle.modules.user.model.User;

public record UserDTO(
        Long id,
        String name,
        String email,
        Role role,
        String avatarUrl,
        boolean active,
        boolean mustChangePassword,
        Long stylistId
) {
    public static UserDTO from(User u) {
        return from(u, null);
    }

    public static UserDTO from(User u, Long stylistId) {
        return new UserDTO(
                u.getId(),
                u.getName(),
                u.getEmail(),
                u.getRole(),
                u.getAvatarUrl(),
                u.isActive(),
                u.isMustChangePassword(),
                stylistId
        );
    }
}
