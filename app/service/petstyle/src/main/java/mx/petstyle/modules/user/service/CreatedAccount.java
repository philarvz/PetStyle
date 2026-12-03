package mx.petstyle.modules.user.service;

import mx.petstyle.modules.user.model.User;

/**
 * Resultado de crear una cuenta de empleado: la entidad persistida y
 * la contrasena temporal en claro para poder mostrarla al admin (una
 * sola vez) y enviarla por correo.
 */
public record CreatedAccount(User user, String temporaryPassword) {
}
