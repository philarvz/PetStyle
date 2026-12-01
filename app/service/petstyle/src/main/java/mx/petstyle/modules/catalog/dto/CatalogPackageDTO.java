package mx.petstyle.modules.catalog.dto;

import mx.petstyle.modules.catalog.model.CatalogPackage;
import mx.petstyle.modules.catalog.model.PackageLabel;
import mx.petstyle.modules.catalog.model.ServiceStatus;

import java.util.List;

public record CatalogPackageDTO(
        Long id,
        String name,
        String description,
        PackageLabel label,
        ServiceStatus status,
        Integer priceCents,
        Integer durationMin,
        boolean featured,
        List<PackageItemDTO> items
) {
    public static CatalogPackageDTO from(CatalogPackage p) {
        return new CatalogPackageDTO(
                p.getId(),
                p.getName(),
                p.getDescription(),
                p.getLabel(),
                p.getStatus(),
                p.getPriceCents(),
                p.getDurationMin(),
                p.isFeatured(),
                p.getItems().stream().map(PackageItemDTO::from).toList()
        );
    }
}
