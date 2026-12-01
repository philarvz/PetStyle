package mx.petstyle.modules.catalog.dto;

import mx.petstyle.modules.catalog.model.PackageItem;

public record PackageItemDTO(
        Long serviceId,
        String serviceName,
        Integer quantity
) {
    public static PackageItemDTO from(PackageItem item) {
        return new PackageItemDTO(
                item.getService().getId(),
                item.getService().getName(),
                item.getQuantity()
        );
    }
}
