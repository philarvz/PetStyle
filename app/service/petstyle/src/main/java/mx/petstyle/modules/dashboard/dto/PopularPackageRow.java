package mx.petstyle.modules.dashboard.dto;

import mx.petstyle.modules.catalog.model.PackageLabel;

/**
 * Fila del top de paquetes del summary. Se construye con una query JPQL
 * `SELECT new ...` sobre Reservation JOIN basePackage.
 */
public record PopularPackageRow(
        Long packageId,
        String name,
        PackageLabel label,
        long reservationCount,
        long revenueCents
) {
}
