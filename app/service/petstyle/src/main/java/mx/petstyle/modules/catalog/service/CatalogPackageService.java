package mx.petstyle.modules.catalog.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.catalog.dto.SavePackageRequest;
import mx.petstyle.modules.catalog.model.CatalogPackage;
import mx.petstyle.modules.catalog.model.CatalogService;
import mx.petstyle.modules.catalog.model.PackageItem;
import mx.petstyle.modules.catalog.model.ServiceStatus;
import mx.petstyle.modules.catalog.repository.CatalogPackageRepository;
import mx.petstyle.modules.catalog.repository.CatalogServiceRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class CatalogPackageService {

    private final CatalogPackageRepository packageRepository;
    private final CatalogServiceRepository serviceRepository;

    public CatalogPackageService(CatalogPackageRepository packageRepository,
                                 CatalogServiceRepository serviceRepository) {
        this.packageRepository = packageRepository;
        this.serviceRepository = serviceRepository;
    }

    @Transactional(readOnly = true)
    public Page<CatalogPackage> list(ServiceStatus status, Pageable pageable) {
        return packageRepository.findAllWithItems(status, pageable);
    }

    @Transactional(readOnly = true)
    public CatalogPackage get(Long id) {
        return packageRepository.findByIdWithItems(id)
                .orElseThrow(() -> ApiException.notFound("Paquete no encontrado: " + id));
    }

    @Transactional
    public CatalogPackage create(SavePackageRequest r) {
        if (packageRepository.existsByNameIgnoreCase(r.name())) {
            throw ApiException.conflict("Ya existe un paquete con el nombre: " + r.name());
        }
        CatalogPackage p = new CatalogPackage();
        applyScalars(p, r);
        replaceItems(p, r.items());
        return packageRepository.save(p);
    }

    @Transactional
    public CatalogPackage update(Long id, SavePackageRequest r) {
        CatalogPackage p = get(id);
        if (!p.getName().equalsIgnoreCase(r.name())
                && packageRepository.existsByNameIgnoreCase(r.name())) {
            throw ApiException.conflict("Ya existe un paquete con el nombre: " + r.name());
        }
        applyScalars(p, r);
        replaceItems(p, r.items());
        return packageRepository.save(p);
    }

    @Transactional
    public CatalogPackage changeStatus(Long id, ServiceStatus status) {
        CatalogPackage p = get(id);
        p.setStatus(status);
        return packageRepository.save(p);
    }

    @Transactional
    public CatalogPackage setFeatured(Long id, boolean featured) {
        CatalogPackage p = get(id);
        p.setFeatured(featured);
        return packageRepository.save(p);
    }

    @Transactional
    public void delete(Long id) {
        if (!packageRepository.existsById(id)) {
            throw ApiException.notFound("Paquete no encontrado: " + id);
        }
        packageRepository.deleteById(id);
    }

    private void applyScalars(CatalogPackage p, SavePackageRequest r) {
        p.setName(r.name().trim());
        p.setDescription(r.description());
        p.setLabel(r.label());
        p.setStatus(r.status() == null ? ServiceStatus.ACTIVE : r.status());
        p.setPriceCents(r.priceCents());
        p.setDurationMin(r.durationMin());
        p.setFeatured(Boolean.TRUE.equals(r.featured()));
    }

    private void replaceItems(CatalogPackage p, List<SavePackageRequest.Item> requested) {
        p.getItems().clear();
        List<PackageItem> rebuilt = new ArrayList<>();
        for (SavePackageRequest.Item req : requested) {
            CatalogService s = serviceRepository.findById(req.serviceId())
                    .orElseThrow(() -> ApiException.badRequest(
                            "Servicio invalido en el paquete: " + req.serviceId()));
            PackageItem it = new PackageItem();
            it.setCatalogPackage(p);
            it.setService(s);
            it.setQuantity(req.quantity());
            rebuilt.add(it);
        }
        p.getItems().addAll(rebuilt);
    }
}
