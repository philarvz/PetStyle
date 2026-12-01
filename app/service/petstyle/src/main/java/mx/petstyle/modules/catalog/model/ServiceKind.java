package mx.petstyle.modules.catalog.model;

/**
 * Tipo del servicio dentro del catalogo.
 * - INDIVIDUAL: se puede reservar directo (RF-SRV).
 * - ADDON:      se cobra como extra sobre una reservacion o paquete (RF-PKG-05).
 */
public enum ServiceKind {
    INDIVIDUAL,
    ADDON
}
