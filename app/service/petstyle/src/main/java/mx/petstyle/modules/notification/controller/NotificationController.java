package mx.petstyle.modules.notification.controller;

import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.modules.notification.dto.NotificationDTO;
import mx.petstyle.modules.notification.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<ApiResponse> list(
            @RequestParam Long reservationId
    ) {
        var items = service.listByReservation(reservationId).stream()
                .map(NotificationDTO::from)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok("Avisos de la reservacion", items));
    }
}
