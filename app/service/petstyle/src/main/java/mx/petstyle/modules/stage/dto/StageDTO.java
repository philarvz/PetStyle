package mx.petstyle.modules.stage.dto;

import mx.petstyle.modules.stage.model.ReservationStage;
import mx.petstyle.modules.stage.model.StageStatus;

import java.time.LocalDateTime;

public record StageDTO(
        Long id,
        Integer position,
        String name,
        StageStatus status,
        LocalDateTime plannedAt,
        LocalDateTime startedAt,
        LocalDateTime completedAt,
        String notes
) {
    public static StageDTO from(ReservationStage s) {
        return new StageDTO(
                s.getId(),
                s.getPosition(),
                s.getName(),
                s.getStatus(),
                s.getPlannedAt(),
                s.getStartedAt(),
                s.getCompletedAt(),
                s.getNotes()
        );
    }
}
