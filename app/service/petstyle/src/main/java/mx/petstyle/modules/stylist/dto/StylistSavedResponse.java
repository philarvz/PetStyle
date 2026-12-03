package mx.petstyle.modules.stylist.dto;

/**
 * Response de alta/edicion de estilista. Solo incluye al estilista en
 * su forma publica. Las credenciales generadas se envian por correo al
 * miembro del equipo; el admin nunca las ve en pantalla.
 */
public record StylistSavedResponse(
        StylistDTO stylist,
        String temporaryPassword
) {
    public static StylistSavedResponse of(StylistDTO stylist) {
        return new StylistSavedResponse(stylist, null);
    }
}
