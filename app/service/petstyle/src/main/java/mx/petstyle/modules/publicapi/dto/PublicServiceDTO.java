package mx.petstyle.modules.publicapi.dto;

import mx.petstyle.modules.catalog.model.CatalogService;
import mx.petstyle.modules.catalog.model.ServiceCategory;

/**
 * Representacion publica de un servicio del catalogo para la landing.
 * Omite campos internos (status, kind) y expone solo lo que sirve al
 * tutor para decidir: nombre, descripcion, categoria, precio, duracion.
 */
public record PublicServiceDTO(
        Long id,
        String name,
        String description,
        ServiceCategory category,
        Integer priceCents,
        Integer durationMin
) {
    public static PublicServiceDTO from(CatalogService s) {
        return new PublicServiceDTO(
                s.getId(),
                s.getName(),
                s.getDescription(),
                s.getCategory(),
                s.getPriceCents(),
                s.getDurationMin()
        );
    }
}
