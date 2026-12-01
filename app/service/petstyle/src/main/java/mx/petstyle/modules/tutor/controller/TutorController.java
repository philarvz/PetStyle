package mx.petstyle.modules.tutor.controller;

import jakarta.validation.Valid;
import mx.petstyle.kernel.ApiResponse;
import mx.petstyle.kernel.PageResponse;
import mx.petstyle.modules.tutor.dto.SaveTutorRequest;
import mx.petstyle.modules.tutor.dto.TutorDTO;
import mx.petstyle.modules.tutor.service.TutorService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tutors")
public class TutorController {

    private final TutorService service;

    public TutorController(TutorService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<ApiResponse> list(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        var pageable = PageRequest.of(page, size, Sort.by("name"));
        Page<TutorDTO> result = service.search(search, pageable).map(TutorDTO::from);
        return ResponseEntity.ok(ApiResponse.ok("Directorio de clientes", PageResponse.from(result)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Tutor", TutorDTO.from(service.get(id))));
    }

    @PostMapping
    public ResponseEntity<ApiResponse> create(@Valid @RequestBody SaveTutorRequest body) {
        var created = service.create(body);
        return ResponseEntity.status(201)
                .body(ApiResponse.created("Tutor creado", TutorDTO.from(created)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse> update(@PathVariable Long id,
                                              @Valid @RequestBody SaveTutorRequest body) {
        var updated = service.update(id, body);
        return ResponseEntity.ok(ApiResponse.ok("Tutor actualizado", TutorDTO.from(updated)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.ok(ApiResponse.ok("Tutor eliminado", null));
    }
}
