package mx.petstyle.modules.stylist.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SaveStylistRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 400) String photoUrl,
        Long userId,
        Boolean active
) {
}
