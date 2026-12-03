package mx.petstyle.modules.stylist.service;

import mx.petstyle.kernel.ApiException;
import mx.petstyle.kernel.PasswordGenerator;
import mx.petstyle.modules.audit.service.AuditService;
import mx.petstyle.modules.stylist.dto.SaveStylistRequest;
import mx.petstyle.modules.stylist.model.Stylist;
import mx.petstyle.modules.stylist.repository.StylistRepository;
import mx.petstyle.modules.user.model.Role;
import mx.petstyle.modules.user.model.User;
import mx.petstyle.modules.user.repository.UserRepository;
import mx.petstyle.modules.user.service.CreatedAccount;
import mx.petstyle.modules.user.service.UserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StylistService {

    private final StylistRepository repository;
    private final UserRepository userRepository;
    private final UserService userService;
    private final PasswordGenerator passwordGenerator;
    private final AuditService auditService;

    public StylistService(StylistRepository repository,
                          UserRepository userRepository,
                          UserService userService,
                          PasswordGenerator passwordGenerator,
                          AuditService auditService) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.userService = userService;
        this.passwordGenerator = passwordGenerator;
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
    public StylistSaveResult create(SaveStylistRequest r) {
        Stylist s = new Stylist();
        applyFields(s, r);

        String tempPassword = null;
        if (r.account() != null && r.account().email() != null && !r.account().email().isBlank()) {
            if (r.userId() != null) {
                throw ApiException.badRequest(
                        "No puedes vincular una cuenta existente y crear una nueva a la vez.");
            }
            Role role = r.account().role() != null ? r.account().role() : Role.ESTILISTA;
            CreatedAccount created = userService.createEmployeeAccount(r.name(), r.account().email(), role);
            s.setUser(created.user());
            tempPassword = created.temporaryPassword();
        }

        Stylist saved = repository.save(s);
        auditService.record("STYLIST_CREATED", "Stylist", saved.getId(),
                "Estilista creado: " + saved.getName());
        if (saved.getUser() != null) {
            auditService.record("EMPLOYEE_ACCOUNT_CREATED", "User", saved.getUser().getId(),
                    "Cuenta de " + saved.getUser().getEmail()
                            + " (" + saved.getUser().getRole() + ") para estilista " + saved.getName());
        }
        return new StylistSaveResult(saved, tempPassword);
    }

    @Transactional
    public StylistSaveResult update(Long id, SaveStylistRequest r) {
        Stylist s = get(id);
        applyFields(s, r);

        String tempPassword = null;
        if (r.account() != null) {
            if (s.getUser() == null
                    && r.account().email() != null
                    && !r.account().email().isBlank()) {
                Role role = r.account().role() != null ? r.account().role() : Role.ESTILISTA;
                CreatedAccount created = userService.createEmployeeAccount(
                        r.name(), r.account().email(), role);
                s.setUser(created.user());
                tempPassword = created.temporaryPassword();
                auditService.record("EMPLOYEE_ACCOUNT_CREATED", "User", created.user().getId(),
                        "Cuenta de " + created.user().getEmail()
                                + " (" + created.user().getRole() + ") para estilista " + s.getName());
            } else if (s.getUser() != null && Boolean.TRUE.equals(r.account().resetPassword())) {
                String newPass = passwordGenerator.generate();
                userService.resetPasswordByAdmin(s.getUser().getId(), newPass);
                tempPassword = newPass;
                auditService.record("EMPLOYEE_PASSWORD_RESET", "User", s.getUser().getId(),
                        "Contraseña restablecida para " + s.getUser().getEmail());
            }
        }

        Stylist saved = repository.save(s);
        auditService.record("STYLIST_UPDATED", "Stylist", saved.getId(),
                "Estilista actualizado: " + saved.getName());
        return new StylistSaveResult(saved, tempPassword);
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

    private void applyFields(Stylist s, SaveStylistRequest r) {
        s.setName(r.name());
        s.setPhotoUrl(r.photoUrl());
        if (r.active() != null) {
            s.setActive(r.active());
        }
        if (r.userId() != null) {
            var user = userRepository.findById(r.userId())
                    .orElseThrow(() -> ApiException.badRequest(
                            "La cuenta de usuario no existe: " + r.userId()));
            s.setUser(user);
        }
    }
}
