package mx.petstyle.modules.stylist.controller;

import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.modules.stylist.dto.StylistDTO;
import mx.petstyle.modules.stylist.service.StylistService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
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
}
