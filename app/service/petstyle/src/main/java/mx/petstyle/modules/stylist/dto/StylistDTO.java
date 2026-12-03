package mx.petstyle.modules.stylist.dto;

import mx.petstyle.modules.stylist.model.Stylist;

public record StylistDTO(
        Long id,
        String name,
        String photoUrl,
        boolean active,
        Long userId,
        String userEmail
) {
    public static StylistDTO from(Stylist s) {
        if (s == null) return null;
        var u = s.getUser();
        return new StylistDTO(
                s.getId(),
                s.getName(),
                s.getPhotoUrl(),
                s.isActive(),
                u == null ? null : u.getId(),
                u == null ? null : u.getEmail()
        );
    }
}
