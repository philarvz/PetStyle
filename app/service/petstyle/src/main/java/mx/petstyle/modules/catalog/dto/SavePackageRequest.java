package mx.petstyle.modules.catalog.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import mx.petstyle.modules.catalog.model.PackageLabel;
import mx.petstyle.modules.catalog.model.ServiceStatus;

import java.util.List;

public record SavePackageRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 400) String description,
        @NotNull PackageLabel label,
        ServiceStatus status,
        @NotNull @Min(0) Integer priceCents,
        @NotNull @Min(5) Integer durationMin,
        Boolean featured,
        @NotEmpty @Valid List<Item> items
) {
    public record Item(
            @NotNull Long serviceId,
            @NotNull @Min(1) Integer quantity
    ) {}
}
