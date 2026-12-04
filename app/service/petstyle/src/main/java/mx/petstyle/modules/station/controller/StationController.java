package mx.petstyle.modules.station.controller;

import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.kernel.CurrentUser;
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
    private final CurrentUser currentUser;

    public StationController(StationService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping
    public ResponseEntity<ApiResponse> list(
            @RequestParam(defaultValue = "true") boolean onlyActive
    ) {
        // Los estilistas solo ven su(s) estacion(es), nunca las de otros
        // titulares: la agenda del dia revelaba el nombre de Pilar al
        // loguearte como Diego. El admin, lider y recepcion ven todo.
        Long stylistScope = currentUser.stylistIdForScopedView();
        var items = service.list(onlyActive).stream()
                .filter(st -> stylistScope == null
                        || (st.getDefaultStylist() != null
                            && stylistScope.equals(st.getDefaultStylist().getId())))
                .map(StationDTO::from)
                .toList();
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
