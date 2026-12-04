package mx.petstyle.modules.publicapi.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import mx.petstyle.modules.pet.model.PetSpecies;

import java.time.LocalDateTime;

/**
 * Reserva enviada desde la landing publica por un tutor sin cuenta.
 * `saveAsClient` corresponde al checkbox "quiero que guarden mis datos".
 * Cuando es false, el tutor se crea con guest=true y no aparece en el
 * directorio de Clientes.
 */
public record PublicReservationRequest(
        @NotBlank @Size(max = 120) String tutorName,
        @NotBlank @Size(max = 20) String phone,
        @Email @Size(max = 160) String email,
        @NotBlank @Size(max = 80) String petName,
        PetSpecies species,
        @Size(max = 80) String breed,
        @NotNull Long serviceId,
        @NotNull LocalDateTime startAt,
        @Size(max = 300) String notes,
        boolean saveAsClient
) {
}
