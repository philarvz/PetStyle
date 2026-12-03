package mx.petstyle.modules.catalog.controller;

import jakarta.validation.Valid;
import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.kernel.PageResponse;
import mx.petstyle.modules.catalog.dto.CatalogServiceDTO;
import mx.petstyle.modules.catalog.dto.SaveServiceRequest;
import mx.petstyle.modules.catalog.model.ServiceCategory;
import mx.petstyle.modules.catalog.model.ServiceKind;
import mx.petstyle.modules.catalog.model.ServiceStatus;
import mx.petstyle.modules.catalog.service.CatalogServiceService;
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
@RequestMapping("/api/services")
public class CatalogServiceController {

    private final CatalogServiceService service;

    public CatalogServiceController(CatalogServiceService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<ApiResponse> list(
            @RequestParam(required = false) ServiceKind kind,
            @RequestParam(required = false) ServiceStatus status,
            @RequestParam(required = false) ServiceCategory category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        var pageable = PageRequest.of(page, size, Sort.by("name"));
        Page<CatalogServiceDTO> result = service.list(kind, status, category, pageable)
                .map(CatalogServiceDTO::from);
        return ResponseEntity.ok(ApiResponse.ok("Listado de servicios", PageResponse.from(result)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Servicio", CatalogServiceDTO.from(service.get(id))));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','ESTILISTA_LIDER')")
    public ResponseEntity<ApiResponse> create(@Valid @RequestBody SaveServiceRequest body) {
        var created = service.create(body);
        return ResponseEntity.status(201)
                .body(ApiResponse.created("Servicio creado", CatalogServiceDTO.from(created)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ESTILISTA_LIDER')")
    public ResponseEntity<ApiResponse> update(@PathVariable Long id,
                                              @Valid @RequestBody SaveServiceRequest body) {
        var updated = service.update(id, body);
        return ResponseEntity.ok(ApiResponse.ok("Servicio actualizado", CatalogServiceDTO.from(updated)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','ESTILISTA_LIDER')")
    public ResponseEntity<ApiResponse> changeStatus(@PathVariable Long id,
                                                    @RequestParam ServiceStatus value) {
        var updated = service.changeStatus(id, value);
        return ResponseEntity.ok(ApiResponse.ok("Estado actualizado", CatalogServiceDTO.from(updated)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Servicio eliminado", null));
    }
}
