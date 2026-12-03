package mx.petstyle.modules.user.model;

/**
 * Roles del dominio PetStyle (seccion 6 del documento de requerimientos).
 * Se exponen tal cual como authority de Spring Security con el prefijo "ROLE_"
 * (ver {@link mx.petstyle.security.CustomUserDetailsService}).
 */
public enum Role {
    ADMIN,
    ESTILISTA_LIDER,
    ESTILISTA,
    RECEPCION
}
