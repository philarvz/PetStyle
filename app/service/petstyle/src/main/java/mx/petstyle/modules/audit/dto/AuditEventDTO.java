package mx.petstyle.modules.audit.dto;

import mx.petstyle.modules.audit.model.AuditEvent;

import java.time.LocalDateTime;

public record AuditEventDTO(
        Long id,
        LocalDateTime occurredAt,
        Long actorUserId,
        String actorEmail,
        String actorName,
        String action,
        String entityType,
        Long entityId,
        String summary,
        String metadata
) {
    public static AuditEventDTO from(AuditEvent e) {
        var actor = e.getActor();
        return new AuditEventDTO(
                e.getId(),
                e.getOccurredAt(),
                actor == null ? null : actor.getId(),
                e.getActorEmail(),
                actor == null ? null : actor.getName(),
                e.getAction(),
                e.getEntityType(),
                e.getEntityId(),
                e.getSummary(),
                e.getMetadata()
        );
    }
}
