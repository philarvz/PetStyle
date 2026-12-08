package mx.petstyle.modules.catalog.repository;

import mx.petstyle.modules.catalog.model.CatalogService;
import mx.petstyle.modules.catalog.model.ServiceCategory;
import mx.petstyle.modules.catalog.model.ServiceKind;
import mx.petstyle.modules.catalog.model.ServiceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CatalogServiceRepository extends JpaRepository<CatalogService, Long> {

    Page<CatalogService> findByKindAndStatus(ServiceKind kind, ServiceStatus status, Pageable pageable);

    Page<CatalogService> findByKind(ServiceKind kind, Pageable pageable);

    Page<CatalogService> findByStatus(ServiceStatus status, Pageable pageable);

    Page<CatalogService> findByCategory(ServiceCategory category, Pageable pageable);

    boolean existsByNameIgnoreCase(String name);

    // Mismo motivo que en CatalogPackageRepository: al editar un servicio y
    // solo cambiar el nombre entre variantes "equivalentes" para la collation
    // accent-insensitive (p. ej. "Corte de Unas" -> "Corte de Uñas"), la
    // consulta ignore-case matcheaba contra el mismo registro y lanzaba un
    // conflicto falso.
    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
