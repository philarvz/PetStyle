package mx.petstyle.modules.station.controller;

import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.modules.station.dto.StationDTO;
import mx.petstyle.modules.station.service.StationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stations")
public class StationController {

    private final StationService service;

    public StationController(StationService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<ApiResponse> list(
            @RequestParam(defaultValue = "true") boolean onlyActive
    ) {
        var items = service.list(onlyActive).stream().map(StationDTO::from).toList();
        return ResponseEntity.ok(ApiResponse.ok("Estaciones", items));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Estación", StationDTO.from(service.get(id))));
    }

    @PatchMapping("/{id}/stylist")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse> assignStylist(
            @PathVariable Long id,
            @RequestParam(required = false) Long value
    ) {
        var updated = service.assignStylist(id, value);
        return ResponseEntity.ok(ApiResponse.ok("Titular actualizado", StationDTO.from(updated)));
    }
}
