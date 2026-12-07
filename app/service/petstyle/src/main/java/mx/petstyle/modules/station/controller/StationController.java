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
        // Para proteger la identidad del equipo, un estilista nunca ve
        // el nombre del titular de estaciones ajenas (antes esto se
        // resolvia filtrando la estacion entera, pero eso rompia a los
        // estilistas sin estacion fija: no tenian donde pintar sus
        // citas puntuales). Hoy devolvemos todas las estaciones activas
        // y solo ocultamos defaultStylist en las que no son suyas.
        Long stylistScope = currentUser.stylistIdForScopedView();
        var items = service.list(onlyActive).stream()
                .map(st -> {
                    if (stylistScope == null) return StationDTO.from(st);
                    boolean isMine = st.getDefaultStylist() != null
                            && stylistScope.equals(st.getDefaultStylist().getId());
                    return isMine ? StationDTO.from(st) : StationDTO.fromHidingStylist(st);
                })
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
