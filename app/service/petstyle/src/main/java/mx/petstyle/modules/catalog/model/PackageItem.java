package mx.petstyle.modules.catalog.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * Relacion muchos-a-muchos entre {@link CatalogPackage} y {@link CatalogService},
 * con cantidad. Se modela como entidad explicita porque los items aparecen en
 * el DTO del paquete (lista de "checks" en RF-PKG-02).
 */
@Entity
@Table(
        name = "catalog_package_item",
        uniqueConstraints = @UniqueConstraint(
                name = "ux_package_item",
                columnNames = {"package_id", "service_id"}
        )
)
public class PackageItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "package_id", nullable = false)
    private CatalogPackage catalogPackage;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "service_id", nullable = false)
    private CatalogService service;

    @Column(nullable = false)
    private Integer quantity = 1;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public CatalogPackage getCatalogPackage() { return catalogPackage; }
    public void setCatalogPackage(CatalogPackage catalogPackage) { this.catalogPackage = catalogPackage; }

    public CatalogService getService() { return service; }
    public void setService(CatalogService service) { this.service = service; }

    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
}
