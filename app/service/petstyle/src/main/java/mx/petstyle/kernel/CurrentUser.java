package mx.petstyle.kernel;

import mx.petstyle.modules.stylist.repository.StylistRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * Helper para resolver datos del principal autenticado sin inyectar
 * SecurityContext por todos lados. Pensado para los controllers que
 * aplican filtros implicitos por rol/cuenta (ej. "un ESTILISTA solo
 * ve sus propias citas").
 */
@Component
public class CurrentUser {

    private final StylistRepository stylistRepository;

    public CurrentUser(StylistRepository stylistRepository) {
        this.stylistRepository = stylistRepository;
    }

    public String email() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;
        return auth.getName();
    }

    public boolean hasRole(String role) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return false;
        String tag = role.startsWith("ROLE_") ? role : "ROLE_" + role;
        return auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals(tag));
    }

    /**
     * Si el usuario autenticado tiene rol ESTILISTA y esta vinculado
     * como Stylist, regresa su id; en cualquier otro caso regresa null
     * (admin/lider/recepcion ven todo).
     */
    public Long stylistIdForScopedView() {
        if (!hasRole("ESTILISTA")) return null;
        String mail = email();
        if (mail == null) return null;
        return stylistRepository.findByUserEmail(mail)
                .map(s -> s.getId())
                .orElse(null);
    }
}
