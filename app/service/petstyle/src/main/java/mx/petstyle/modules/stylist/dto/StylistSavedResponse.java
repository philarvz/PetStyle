package mx.petstyle.modules.stylist.dto;

/**
 * Response de alta/edicion de estilista. Incluye el estilista en su
 * forma publica y, solo cuando se acaba de generar, la contrasena
 * temporal para que el admin pueda compartirla si el correo no llegó.
 */
public record StylistSavedResponse(
        StylistDTO stylist,
        String temporaryPassword
) {
}
