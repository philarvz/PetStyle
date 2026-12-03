package mx.petstyle.modules.catalog.controller;

import jakarta.validation.Valid;
import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.kernel.PageResponse;
import mx.petstyle.modules.catalog.dto.CatalogPackageDTO;
import mx.petstyle.modules.catalog.dto.SavePackageRequest;
import mx.petstyle.modules.catalog.model.ServiceStatus;
import mx.petstyle.modules.catalog.service.CatalogPackageService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/packages")
public class CatalogPackageController {

    private final CatalogPackageService service;

    public CatalogPackageController(CatalogPackageService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<ApiResponse> list(
            @RequestParam(required = false) ServiceStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        var pageable = PageRequest.of(page, size, Sort.by(Sort.Order.desc("featured"), Sort.Order.asc("name")));
        Page<CatalogPackageDTO> result = service.list(status, pageable).map(CatalogPackageDTO::from);
        return ResponseEntity.ok(ApiResponse.ok("Listado de paquetes", PageResponse.from(result)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Paquete", CatalogPackageDTO.from(service.get(id))));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','ESTILISTA_LIDER')")
    public ResponseEntity<ApiResponse> create(@Valid @RequestBody SavePackageRequest body) {
        var created = service.create(body);
        return ResponseEntity.status(201)
                .body(ApiResponse.created("Paquete creado", CatalogPackageDTO.from(created)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ESTILISTA_LIDER')")
    public ResponseEntity<ApiResponse> update(@PathVariable Long id,
                                              @Valid @RequestBody SavePackageRequest body) {
        var updated = service.update(id, body);
        return ResponseEntity.ok(ApiResponse.ok("Paquete actualizado", CatalogPackageDTO.from(updated)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','ESTILISTA_LIDER')")
    public ResponseEntity<ApiResponse> changeStatus(@PathVariable Long id,
                                                    @RequestParam ServiceStatus value) {
        var updated = service.changeStatus(id, value);
        return ResponseEntity.ok(ApiResponse.ok("Estado actualizado", CatalogPackageDTO.from(updated)));
    }

    @PatchMapping("/{id}/featured")
    @PreAuthorize("hasAnyRole('ADMIN','ESTILISTA_LIDER')")
    public ResponseEntity<ApiResponse> setFeatured(@PathVariable Long id,
                                                   @RequestParam boolean value) {
        var updated = service.setFeatured(id, value);
        return ResponseEntity.ok(ApiResponse.ok("Destacado actualizado", CatalogPackageDTO.from(updated)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Paquete eliminado", null));
    }
}
