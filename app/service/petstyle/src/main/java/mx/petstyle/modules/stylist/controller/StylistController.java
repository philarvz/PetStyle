package mx.petstyle.modules.stylist.controller;

import jakarta.validation.Valid;
import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.modules.stylist.dto.SaveStylistRequest;
import mx.petstyle.modules.stylist.dto.StylistDTO;
import mx.petstyle.modules.stylist.dto.StylistSavedResponse;
import mx.petstyle.modules.stylist.service.StylistService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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
@RequestMapping("/api/stylists")
public class StylistController {

    private final StylistService service;

    public StylistController(StylistService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<ApiResponse> list(
            @RequestParam(defaultValue = "true") boolean onlyActive
    ) {
        var items = service.list(onlyActive).stream().map(StylistDTO::from).toList();
        return ResponseEntity.ok(ApiResponse.ok("Estilistas", items));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Estilista", StylistDTO.from(service.get(id))));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse> create(@Valid @RequestBody SaveStylistRequest body) {
        var result = service.create(body);
        var payload = new StylistSavedResponse(
                StylistDTO.from(result.stylist()),
                result.temporaryPassword());
        return ResponseEntity.status(201)
                .body(ApiResponse.created("Estilista creado", payload));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse> update(@PathVariable Long id,
                                              @Valid @RequestBody SaveStylistRequest body) {
        var result = service.update(id, body);
        var payload = new StylistSavedResponse(
                StylistDTO.from(result.stylist()),
                result.temporaryPassword());
        return ResponseEntity.ok(ApiResponse.ok("Estilista actualizado", payload));
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse> setActive(@PathVariable Long id,
                                                 @RequestParam boolean value) {
        var updated = service.setActive(id, value);
        return ResponseEntity.ok(ApiResponse.ok("Estado actualizado", StylistDTO.from(updated)));
    }
}
