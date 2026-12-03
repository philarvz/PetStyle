package mx.petstyle.modules.dashboard.controller;

import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.kernel.CurrentUser;
import mx.petstyle.modules.dashboard.service.DashboardService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService service;
    private final CurrentUser currentUser;

    public DashboardController(DashboardService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse> summary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        Long stylistScope = currentUser.stylistIdForScopedView();
        return ResponseEntity.ok(ApiResponse.ok(
                "Resumen del día",
                service.summary(date, stylistScope)));
    }
}
