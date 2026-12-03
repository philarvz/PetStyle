package mx.petstyle.modules.catalog.repository;

import mx.petstyle.modules.catalog.model.CatalogPackage;
import mx.petstyle.modules.catalog.model.ServiceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface CatalogPackageRepository extends JpaRepository<CatalogPackage, Long> {

    @Query("""
            SELECT DISTINCT p FROM CatalogPackage p
            LEFT JOIN FETCH p.items it
            LEFT JOIN FETCH it.service
            WHERE (:status IS NULL OR p.status = :status)
            """)
    Page<CatalogPackage> findAllWithItems(ServiceStatus status, Pageable pageable);

    @Query("""
            SELECT p FROM CatalogPackage p
            LEFT JOIN FETCH p.items it
            LEFT JOIN FETCH it.service
            WHERE p.id = :id
            """)
    Optional<CatalogPackage> findByIdWithItems(Long id);

    boolean existsByNameIgnoreCase(String name);
}
