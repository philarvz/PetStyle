package mx.petstyle.modules.tutor.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import mx.petstyle.modules.pet.model.PetSpecies;
import mx.petstyle.modules.tutor.model.MembershipType;

import java.time.LocalDate;
import java.util.List;

public record SaveTutorRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 20) String phone,
        @Email @Size(max = 160) String email,
        MembershipType membership,
        Long habitualPackageId,
        @NotEmpty @Valid List<PetInput> pets
) {
    public record PetInput(
            Long id,
            @NotBlank @Size(max = 80) String name,
            @NotNull PetSpecies species,
            @Size(max = 80) String breed,
            LocalDate birthDate,
            @Size(max = 400) String photoUrl,
            @Size(max = 500) String careNotes,
            @Size(max = 400) String groomingPrefs
    ) {}
}
