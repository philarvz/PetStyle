package mx.petstyle.modules.notification.repository;

import mx.petstyle.modules.notification.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("""
            SELECT n FROM Notification n
            JOIN FETCH n.tutor
            JOIN FETCH n.reservation
            WHERE n.reservation.id = :reservationId
            ORDER BY n.sentAt DESC
            """)
    List<Notification> findByReservationId(@Param("reservationId") Long reservationId);
}
