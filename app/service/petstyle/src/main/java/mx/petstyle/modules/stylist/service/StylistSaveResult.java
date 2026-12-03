package mx.petstyle.modules.stylist.service;

import mx.petstyle.modules.stylist.model.Stylist;

/**
 * Resultado del alta/edicion: el estilista y, cuando se acaba de
 * generar, la contrasena temporal en claro (null en edicion sin
 * reset). Solo se devuelve una vez al admin.
 */
public record StylistSaveResult(Stylist stylist, String temporaryPassword) {
}
