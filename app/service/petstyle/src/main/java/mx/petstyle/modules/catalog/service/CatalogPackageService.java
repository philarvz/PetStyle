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
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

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
        syncItems(p, r.items());
        return packageRepository.save(p);
    }

    @Transactional
    public CatalogPackage update(Long id, SavePackageRequest r) {
        CatalogPackage p = get(id);
        // El check excluye el propio id: antes usabamos existsByNameIgnoreCase
        // + un equalsIgnoreCase previo en Java, pero MySQL compara con la
        // collation accent-insensitive del schema (utf8mb4_0900_ai_ci) y Java
        // no. Al cambiar "Bano Suave" por "Baño Suave" el equalsIgnoreCase
        // daba falso ("ñ" != "n"), se caia al query, y la BD encontraba el
        // mismo registro -> conflicto fantasma.
        if (packageRepository.existsByNameIgnoreCaseAndIdNot(r.name(), id)) {
            throw ApiException.conflict("Ya existe un paquete con el nombre: " + r.name());
        }
        applyScalars(p, r);
        syncItems(p, r.items());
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

    /**
     * Mezcla los items existentes con los solicitados en vez de hacer
     * clear() + addAll(). El patron anterior rompia en UPDATE porque
     * Hibernate, con cascade=ALL + orphanRemoval=true, dentro de un mismo
     * flush ejecuta los INSERT antes de los DELETE para la misma tabla:
     * las filas nuevas chocaban contra el UNIQUE (package_id, service_id)
     * de las filas viejas aun no borradas y la BD devolvia
     * "Duplicate entry 'X-Y' for key 'catalog_package_item.ux_package_item'".
     *
     * El sync por service_id resuelve el problema sin tocar la cascada:
     *  - los items cuyo servicio sigue en la request se conservan (solo se
     *    actualiza quantity si cambio), asi no se re-insertan
     *  - los que ya no estan en la request se eliminan (orphanRemoval)
     *  - los nuevos se agregan como antes
     */
    private void syncItems(CatalogPackage p, List<SavePackageRequest.Item> requested) {
        if (requested == null || requested.isEmpty()) {
            p.getItems().clear();
            return;
        }

        Map<Long, SavePackageRequest.Item> wanted = new HashMap<>();
        for (SavePackageRequest.Item req : requested) {
            if (req == null || req.serviceId() == null) continue;
            wanted.put(req.serviceId(), req);
        }

        // 1) Quitar los items cuyo servicio ya no se desea (orphanRemoval los borra).
        p.getItems().removeIf(existing ->
                existing.getService() == null
                        || !wanted.containsKey(existing.getService().getId()));

        // 2) Actualizar quantity en los items que se conservan y registrar
        //    los service_id ya presentes para no re-crearlos.
        Map<Long, PackageItem> stillPresent = new HashMap<>();
        for (PackageItem existing : p.getItems()) {
            Long sid = existing.getService().getId();
            SavePackageRequest.Item req = wanted.get(sid);
            if (!Objects.equals(existing.getQuantity(), req.quantity())) {
                existing.setQuantity(req.quantity());
            }
            stillPresent.put(sid, existing);
        }

        // 3) Insertar los realmente nuevos.
        List<PackageItem> toAdd = new ArrayList<>();
        for (SavePackageRequest.Item req : requested) {
            if (req == null || req.serviceId() == null) continue;
            if (stillPresent.containsKey(req.serviceId())) continue;
            CatalogService s = serviceRepository.findById(req.serviceId())
                    .orElseThrow(() -> ApiException.badRequest(
                            "Servicio invalido en el paquete: " + req.serviceId()));
            PackageItem it = new PackageItem();
            it.setCatalogPackage(p);
            it.setService(s);
            it.setQuantity(req.quantity());
            toAdd.add(it);
        }
        p.getItems().addAll(toAdd);
    }
}
