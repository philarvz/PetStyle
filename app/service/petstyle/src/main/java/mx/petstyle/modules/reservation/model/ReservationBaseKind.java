package mx.petstyle.modules.reservation.model;

/**
 * Discrimina si el cuerpo principal de la reservacion es un paquete o
 * un servicio individual. Solo uno de los dos FK quedara seteado.
 */
public enum ReservationBaseKind {
    PACKAGE,
    SERVICE
}
