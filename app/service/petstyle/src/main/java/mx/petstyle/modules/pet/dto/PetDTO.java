package mx.petstyle.modules.pet.dto;

import mx.petstyle.modules.pet.model.Pet;
import mx.petstyle.modules.pet.model.PetSpecies;

import java.time.LocalDate;

public record PetDTO(
        Long id,
        String name,
        PetSpecies species,
        String breed,
        LocalDate birthDate,
        String photoUrl,
        String careNotes,
        String groomingPrefs
) {
    public static PetDTO from(Pet p) {
        return new PetDTO(
                p.getId(),
                p.getName(),
                p.getSpecies(),
                p.getBreed(),
                p.getBirthDate(),
                p.getPhotoUrl(),
                p.getCareNotes(),
                p.getGroomingPrefs()
        );
    }
}
