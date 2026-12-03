package mx.petstyle.modules.stylist.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.modules.audit.service.AuditService;
import mx.petstyle.modules.stylist.dto.SaveStylistRequest;
import mx.petstyle.modules.stylist.model.Stylist;
import mx.petstyle.modules.stylist.repository.StylistRepository;
import mx.petstyle.modules.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StylistService {

    private final StylistRepository repository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public StylistService(StylistRepository repository,
                          UserRepository userRepository,
                          AuditService auditService) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<Stylist> list(boolean onlyActive) {
        return onlyActive ? repository.findByActiveTrueOrderByNameAsc()
                          : repository.findAllByOrderByNameAsc();
    }

    @Transactional(readOnly = true)
    public Stylist get(Long id) {
        return repository.findByIdFetchingUser(id)
                .orElseThrow(() -> ApiException.notFound("Estilista no encontrado: " + id));
    }

    @Transactional
    public Stylist create(SaveStylistRequest r) {
        Stylist s = new Stylist();
        apply(s, r);
        Stylist saved = repository.save(s);
        auditService.record("STYLIST_CREATED", "Stylist", saved.getId(),
                "Estilista creado: " + saved.getName());
        return saved;
    }

    @Transactional
    public Stylist update(Long id, SaveStylistRequest r) {
        Stylist s = get(id);
        apply(s, r);
        Stylist saved = repository.save(s);
        auditService.record("STYLIST_UPDATED", "Stylist", saved.getId(),
                "Estilista actualizado: " + saved.getName());
        return saved;
    }

    @Transactional
    public Stylist setActive(Long id, boolean active) {
        Stylist s = get(id);
        s.setActive(active);
        Stylist saved = repository.save(s);
        auditService.record(
                active ? "STYLIST_REACTIVATED" : "STYLIST_DEACTIVATED",
                "Stylist", saved.getId(),
                (active ? "Estilista reactivado: " : "Estilista desactivado: ") + saved.getName());
        return saved;
    }

    private void apply(Stylist s, SaveStylistRequest r) {
        s.setName(r.name());
        s.setPhotoUrl(r.photoUrl());
        if (r.active() != null) {
            s.setActive(r.active());
        }
        if (r.userId() == null) {
            s.setUser(null);
        } else {
            var user = userRepository.findById(r.userId())
                    .orElseThrow(() -> ApiException.badRequest(
                            "La cuenta de usuario no existe: " + r.userId()));
            s.setUser(user);
        }
    }
}
