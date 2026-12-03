package mx.petstyle.modules.stage.repository;

import mx.petstyle.modules.stage.model.ReservationStage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReservationStageRepository extends JpaRepository<ReservationStage, Long> {

    List<ReservationStage> findByReservationIdOrderByPositionAsc(Long reservationId);
}
