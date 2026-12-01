package mx.petstyle.modules.tutor.dto;

import mx.petstyle.modules.pet.dto.PetDTO;
import mx.petstyle.modules.tutor.model.MembershipType;
import mx.petstyle.modules.tutor.model.Tutor;

import java.util.List;

public record TutorDTO(
        Long id,
        String name,
        String phone,
        String email,
        MembershipType membership,
        Long habitualPackageId,
        String habitualPackageName,
        List<PetDTO> pets
) {
    public static TutorDTO from(Tutor t) {
        var pkg = t.getHabitualPackage();
        return new TutorDTO(
                t.getId(),
                t.getName(),
                t.getPhone(),
                t.getEmail(),
                t.getMembership(),
                pkg == null ? null : pkg.getId(),
                pkg == null ? null : pkg.getName(),
                t.getPets().stream().map(PetDTO::from).toList()
        );
    }
}
