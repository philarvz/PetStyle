package mx.petstyle.modules.reservation.controller;

import jakarta.validation.Valid;
import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.kernel.CurrentUser;
import mx.petstyle.modules.reservation.dto.ConfirmReservationsRequest;
import mx.petstyle.modules.reservation.dto.ReservationDTO;
import mx.petstyle.modules.reservation.dto.SaveReservationRequest;
import mx.petstyle.modules.reservation.model.ReservationStatus;
import mx.petstyle.modules.reservation.service.ReservationService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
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

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService service;
    private final CurrentUser currentUser;

    public ReservationController(ReservationService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping
    public ResponseEntity<ApiResponse> listForDay(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) ReservationStatus status
    ) {
        LocalDate day = date != null ? date : LocalDate.now();
        Long stylistScope = currentUser.stylistIdForScopedView();
        var items = service.listForDay(day, status).stream()
                .filter(r -> stylistScope == null
                        || (r.getStylist() != null && stylistScope.equals(r.getStylist().getId())))
                .map(ReservationDTO::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok("Reservaciones", items));
    }

    @GetMapping("/pending-count")
    public ResponseEntity<ApiResponse> pendingCount() {
        return ResponseEntity.ok(
                ApiResponse.ok("Reservaciones pendientes", Map.of("count", service.countPending())));
    }

    @GetMapping("/history")
    public ResponseEntity<ApiResponse> history(
            @RequestParam(defaultValue = "30") int days
    ) {
        Long stylistScope = currentUser.stylistIdForScopedView();
        var items = service.history(days).stream()
                .filter(r -> stylistScope == null
                        || (r.getStylist() != null && stylistScope.equals(r.getStylist().getId())))
                .map(ReservationDTO::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok("Historial de reservaciones", items));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Reservación", ReservationDTO.from(service.get(id))));
    }

    @PostMapping
    public ResponseEntity<ApiResponse> create(@Valid @RequestBody SaveReservationRequest body) {
        var created = service.create(body);
        // Recarga con fetch joins para que el DTO no dispare lazy fuera del tx.
        var dto = ReservationDTO.from(service.get(created.getId()));
        return ResponseEntity.status(201).body(ApiResponse.created("Reservación creada", dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse> update(@PathVariable Long id,
                                              @Valid @RequestBody SaveReservationRequest body) {
        service.update(id, body);
        var dto = ReservationDTO.from(service.get(id));
        return ResponseEntity.ok(ApiResponse.ok("Reservación actualizada", dto));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse> changeStatus(@PathVariable Long id,
                                                    @RequestParam ReservationStatus value) {
        service.changeStatus(id, value);
        var dto = ReservationDTO.from(service.get(id));
        return ResponseEntity.ok(ApiResponse.ok("Estado actualizado", dto));
    }

    @PostMapping("/confirm")
    public ResponseEntity<ApiResponse> confirm(@RequestBody(required = false) ConfirmReservationsRequest body) {
        LocalDate day = (body != null && body.date() != null) ? body.date() : LocalDate.now();
        var ids = body == null ? null : body.ids();
        int updated = service.confirmPending(day, ids);
        return ResponseEntity.ok(ApiResponse.ok(
                "Reservaciones confirmadas",
                Map.of("updated", updated, "date", day.toString())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Reservación eliminada", null));
    }
}
