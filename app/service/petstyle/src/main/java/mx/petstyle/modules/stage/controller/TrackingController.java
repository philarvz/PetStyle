package mx.petstyle.modules.stage.controller;

import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.kernel.CurrentUser;
import mx.petstyle.modules.reservation.dto.ReservationDTO;
import mx.petstyle.modules.stage.service.TrackingService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/tracking")
public class TrackingController {

    private final TrackingService service;
    private final CurrentUser currentUser;

    public TrackingController(TrackingService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping("/board")
    public ResponseEntity<ApiResponse> board(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        var day = date != null ? date : LocalDate.now();
        Long stylistScope = currentUser.stylistIdForScopedView();
        var items = service.boardForDay(day, stylistScope).stream()
                .map(ReservationDTO::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok("Tablero de seguimiento", items));
    }

    @PostMapping("/reservations/{id}/check-in")
    public ResponseEntity<ApiResponse> checkIn(@PathVariable Long id) {
        var r = service.checkIn(id);
        return ResponseEntity.ok(ApiResponse.ok("Ingreso registrado", ReservationDTO.from(r)));
    }

    @PostMapping("/reservations/{id}/advance")
    public ResponseEntity<ApiResponse> advance(@PathVariable Long id) {
        var r = service.advance(id);
        return ResponseEntity.ok(ApiResponse.ok("Etapa avanzada", ReservationDTO.from(r)));
    }

    @PostMapping("/reservations/{id}/notify")
    public ResponseEntity<ApiResponse> notifyTutor(@PathVariable Long id) {
        var r = service.notifyTutor(id);
        return ResponseEntity.ok(ApiResponse.ok("Tutor avisado", ReservationDTO.from(r)));
    }

    @PostMapping("/reservations/{id}/deliver")
    public ResponseEntity<ApiResponse> deliver(@PathVariable Long id) {
        var r = service.deliver(id);
        return ResponseEntity.ok(ApiResponse.ok("Reservación entregada", ReservationDTO.from(r)));
    }

    @PostMapping("/notify-ready")
    public ResponseEntity<ApiResponse> notifyAllReady(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        var day = date != null ? date : LocalDate.now();
        int count = service.notifyAllReady(day);
        return ResponseEntity.ok(ApiResponse.ok(
                "Tutores avisados",
                Map.of("notified", count, "date", day.toString())));
    }

    @PatchMapping("/stages/{id}/notes")
    public ResponseEntity<ApiResponse> updateStageNotes(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        var r = service.updateStageNotes(id, body.getOrDefault("notes", ""));
        return ResponseEntity.ok(ApiResponse.ok("Notas actualizadas", ReservationDTO.from(r)));
    }
}
