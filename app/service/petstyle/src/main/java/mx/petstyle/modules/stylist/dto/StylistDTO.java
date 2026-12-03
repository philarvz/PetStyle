package mx.petstyle.modules.stylist.dto;

import mx.petstyle.modules.stylist.model.Stylist;

public record StylistDTO(
        Long id,
        String name,
        String photoUrl,
        boolean active
) {
    public static StylistDTO from(Stylist s) {
        if (s == null) return null;
        return new StylistDTO(s.getId(), s.getName(), s.getPhotoUrl(), s.isActive());
    }
}
