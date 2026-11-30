package mx.petstyle.modules.catalog.dto;

import mx.petstyle.modules.catalog.model.CatalogService;
import mx.petstyle.modules.catalog.model.ServiceCategory;
import mx.petstyle.modules.catalog.model.ServiceKind;
import mx.petstyle.modules.catalog.model.ServiceStatus;

public record CatalogServiceDTO(
        Long id,
        String name,
        String description,
        ServiceCategory category,
        ServiceKind kind,
        ServiceStatus status,
        Integer priceCents,
        Integer durationMin
) {
    public static CatalogServiceDTO from(CatalogService s) {
        return new CatalogServiceDTO(
                s.getId(),
                s.getName(),
                s.getDescription(),
                s.getCategory(),
                s.getKind(),
                s.getStatus(),
                s.getPriceCents(),
                s.getDurationMin()
        );
    }
}
