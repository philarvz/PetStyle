package mx.petstyle.modules.publicapi.controller;

import jakarta.validation.Valid;
import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.modules.publicapi.dto.PublicReservationRequest;
import mx.petstyle.modules.publicapi.dto.PublicReservationResponse;
import mx.petstyle.modules.publicapi.dto.PublicServiceDTO;
import mx.petstyle.modules.publicapi.service.PublicReservationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints abiertos para la landing publica (sin autenticacion). La
 * SecurityConfig los libera por path (/api/public/**).
 */
@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final PublicReservationService service;

    public PublicController(PublicReservationService service) {
        this.service = service;
    }

    @GetMapping("/services")
    public ResponseEntity<ApiResponse> services() {
        var items = service.publicServices().stream()
                .map(PublicServiceDTO::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok("Catalogo publico", items));
    }

    @PostMapping("/reservations")
    public ResponseEntity<ApiResponse> createReservation(
            @Valid @RequestBody PublicReservationRequest body) {
        PublicReservationResponse created = service.create(body);
        return ResponseEntity.status(201).body(
                ApiResponse.created("Reservacion recibida", created));
    }
}
