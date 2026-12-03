package mx.petstyle.modules.audit.service;

import mx.petstyle.modules.audit.model.AuditEvent;
import mx.petstyle.modules.audit.repository.AuditEventRepository;
import mx.petstyle.modules.user.model.User;
import mx.petstyle.modules.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Registra cada accion relevante del sistema en audit_event. El actor
 * se toma del SecurityContext si existe (filtro JWT setea el principal
 * con el email del usuario); si no, se pasa `actorEmailOverride` para
 * casos como login fallido. La escritura se ejecuta en una tx propia
 * (REQUIRES_NEW) para que un rollback del caso de uso no borre la
 * bitacora, excepto cuando se graba desde login (ahi no hay tx viva).
 */
@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    private final AuditEventRepository repository;
    private final UserRepository userRepository;

    public AuditService(AuditEventRepository repository,
                        UserRepository userRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String action, String entityType, Long entityId, String summary) {
        record(action, entityType, entityId, summary, null, null);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String action, String entityType, Long entityId,
                       String summary, Map<String, ?> metadata) {
        record(action, entityType, entityId, summary, metadata, null);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String action, String entityType, Long entityId,
                       String summary, Map<String, ?> metadata,
                       String actorEmailOverride) {
        try {
            AuditEvent e = new AuditEvent();
            e.setAction(action);
            e.setEntityType(entityType);
            e.setEntityId(entityId);
            e.setSummary(summary);
            e.setOccurredAt(LocalDateTime.now());
            e.setMetadata(serializeMetadata(metadata));

            String email = actorEmailOverride != null ? actorEmailOverride : currentPrincipalEmail();
            e.setActorEmail(email);
            if (email != null) {
                userRepository.findByEmailIgnoreCase(email).ifPresent(e::setActor);
            }

            repository.save(e);
        } catch (RuntimeException ex) {
            // La auditoria nunca debe tumbar el caso de uso principal.
            log.warn("No se pudo registrar evento de auditoria action={} entity={}/{}",
                    action, entityType, entityId, ex);
        }
    }

    @Transactional(readOnly = true)
    public Page<AuditEvent> search(String entityType, Long entityId, String action,
                                   String actorEmail, LocalDateTime from, LocalDateTime to,
                                   Pageable pageable) {
        return repository.search(
                nullIfBlank(entityType),
                entityId,
                nullIfBlank(action),
                nullIfBlank(actorEmail),
                from,
                to,
                pageable);
    }

    private static String nullIfBlank(String s) {
        return s == null || s.isBlank() ? null : s;
    }

    private static String currentPrincipalEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return null;
        }
        Object principal = auth.getPrincipal();
        if (principal instanceof org.springframework.security.core.userdetails.User u) {
            return u.getUsername();
        }
        return auth.getName();
    }

    private static String serializeMetadata(Map<String, ?> metadata) {
        if (metadata == null || metadata.isEmpty()) {
            return null;
        }
        // Serializacion simple a {"k":"v",...}. Para payloads chicos y
        // seguros (claves/valores ya controlados por el caller) alcanza.
        // Si en el futuro se usan objetos complejos, cambiar a Jackson.
        StringBuilder sb = new StringBuilder("{");
        boolean first = true;
        for (Map.Entry<String, ?> entry : new LinkedHashMap<>(metadata).entrySet()) {
            if (!first) sb.append(',');
            sb.append('"').append(escape(entry.getKey())).append('"').append(':');
            Object v = entry.getValue();
            if (v == null) {
                sb.append("null");
            } else if (v instanceof Number || v instanceof Boolean) {
                sb.append(v);
            } else {
                sb.append('"').append(escape(v.toString())).append('"');
            }
            first = false;
        }
        sb.append('}');
        return sb.length() > 2000 ? sb.substring(0, 2000) : sb.toString();
    }

    private static String escape(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
