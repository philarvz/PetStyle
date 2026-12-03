package mx.petstyle.modules.catalog.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import mx.petstyle.modules.catalog.model.ServiceCategory;
import mx.petstyle.modules.catalog.model.ServiceKind;
import mx.petstyle.modules.catalog.model.ServiceStatus;

public record SaveServiceRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 400) String description,
        @NotNull ServiceCategory category,
        @NotNull ServiceKind kind,
        ServiceStatus status,
        @NotNull @Min(0) Integer priceCents,
        @NotNull @Min(5) Integer durationMin
) {}
