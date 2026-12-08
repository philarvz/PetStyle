package mx.petstyle.modules.catalog.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.catalog.dto.SaveServiceRequest;
import mx.petstyle.modules.catalog.model.CatalogService;
import mx.petstyle.modules.catalog.model.ServiceCategory;
import mx.petstyle.modules.catalog.model.ServiceKind;
import mx.petstyle.modules.catalog.model.ServiceStatus;
import mx.petstyle.modules.catalog.repository.CatalogServiceRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CatalogServiceService {

    private final CatalogServiceRepository repository;

    public CatalogServiceService(CatalogServiceRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public Page<CatalogService> list(ServiceKind kind,
                                     ServiceStatus status,
                                     ServiceCategory category,
                                     Pageable pageable) {
        if (kind != null && status != null) {
            return repository.findByKindAndStatus(kind, status, pageable);
        }
        if (kind != null) return repository.findByKind(kind, pageable);
        if (status != null) return repository.findByStatus(status, pageable);
        if (category != null) return repository.findByCategory(category, pageable);
        return repository.findAll(pageable);
    }

    @Transactional(readOnly = true)
    public CatalogService get(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Servicio no encontrado: " + id));
    }

    @Transactional
    public CatalogService create(SaveServiceRequest r) {
        if (repository.existsByNameIgnoreCase(r.name())) {
            throw ApiException.conflict("Ya existe un servicio con el nombre: " + r.name());
        }
        CatalogService s = new CatalogService();
        apply(s, r);
        return repository.save(s);
    }

    @Transactional
    public CatalogService update(Long id, SaveServiceRequest r) {
        CatalogService s = get(id);
        // Mismo caso que en paquetes: el equalsIgnoreCase de Java es
        // accent-sensitive y la collation de MySQL (utf8mb4_0900_ai_ci) no.
        // Al cambiar "Corte de Unas" por "Corte de Uñas" el guard local
        // dejaba pasar la consulta y la BD encontraba al mismo registro,
        // lanzando un conflicto fantasma. Excluimos el propio id en el
        // query y nos olvidamos del guard local.
        if (repository.existsByNameIgnoreCaseAndIdNot(r.name(), id)) {
            throw ApiException.conflict("Ya existe un servicio con el nombre: " + r.name());
        }
        apply(s, r);
        return repository.save(s);
    }

    @Transactional
    public CatalogService changeStatus(Long id, ServiceStatus status) {
        CatalogService s = get(id);
        s.setStatus(status);
        return repository.save(s);
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw ApiException.notFound("Servicio no encontrado: " + id);
        }
        repository.deleteById(id);
    }

    private void apply(CatalogService s, SaveServiceRequest r) {
        s.setName(r.name().trim());
        s.setDescription(r.description());
        s.setCategory(r.category());
        s.setKind(r.kind());
        s.setStatus(r.status() == null ? ServiceStatus.ACTIVE : r.status());
        s.setPriceCents(r.priceCents());
        s.setDurationMin(r.durationMin());
    }
}
