package mx.petstyle.modules.reservation.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import mx.petstyle.modules.reservation.model.ReservationBaseKind;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Entrada para crear o actualizar una reservacion. baseKind determina
 * cual de los dos id (packageId/serviceId) debe venir. endAt se ignora:
 * se calcula en el service como start + duracion base + duracion addons
 * para que RN-02 quede garantizado del lado del servidor.
 */
public record SaveReservationRequest(
        @NotNull Long petId,
        @NotNull Long stationId,
        @NotNull Long stylistId,
        @NotNull ReservationBaseKind baseKind,
        Long packageId,
        Long serviceId,
        @NotNull LocalDateTime startAt,
        @Size(max = 400) String notes,
        List<@NotNull Long> addonServiceIds
) {}
