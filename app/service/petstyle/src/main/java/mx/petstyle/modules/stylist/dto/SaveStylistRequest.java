package mx.petstyle.modules.stylist.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import mx.petstyle.modules.user.model.Role;

public record SaveStylistRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 400) String photoUrl,
        Long userId,
        Boolean active,
        Account account
) {
    public record Account(
            @Email @Size(max = 160) String email,
            @Size(min = 6, max = 120) String password,
            Role role
    ) {
    }
}
