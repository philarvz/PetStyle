package mx.petstyle.modules.reservation.repository;

import mx.petstyle.modules.dashboard.dto.PopularPackageRow;
import mx.petstyle.modules.reservation.model.Reservation;
import mx.petstyle.modules.reservation.model.ReservationStatus;
import mx.petstyle.modules.stage.model.ReservationStage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    /**
     * Todas las reservaciones cuyo rango toca el dia [dayStart, dayEnd). Trae
     * pet, tutor, station, stylist y base precargados para pintar la vista
     * de columnas sin N+1.
     */
    @Query("""
            SELECT DISTINCT r FROM Reservation r
            JOIN FETCH r.pet p
            JOIN FETCH p.tutor
            JOIN FETCH r.station
            JOIN FETCH r.stylist
            LEFT JOIN FETCH r.basePackage
            LEFT JOIN FETCH r.baseService
            LEFT JOIN FETCH r.addons a
            LEFT JOIN FETCH a.service
            WHERE r.startAt < :dayEnd AND r.endAt > :dayStart
            ORDER BY r.startAt ASC
            """)
    List<Reservation> findForDay(@Param("dayStart") LocalDateTime dayStart,
                                 @Param("dayEnd") LocalDateTime dayEnd);

    @Query("""
            SELECT r FROM Reservation r
            JOIN FETCH r.pet p
            JOIN FETCH p.tutor
            JOIN FETCH r.station
            JOIN FETCH r.stylist
            LEFT JOIN FETCH r.basePackage
            LEFT JOIN FETCH r.baseService
            LEFT JOIN FETCH r.addons a
            LEFT JOIN FETCH a.service
            WHERE r.id = :id
            """)
    Optional<Reservation> findByIdFetching(@Param("id") Long id);

    /**
     * RN-03: cuenta reservaciones activas cuyo rango se traslapa con
     * [startAt, endAt) en la misma estacion, excluyendo la propia (ignoreId)
     * si se esta editando. CANCELADA y NO_SHOW no bloquean.
     */
    @Query("""
            SELECT COUNT(r) FROM Reservation r
            WHERE r.station.id = :stationId
              AND r.status <> mx.petstyle.modules.reservation.model.ReservationStatus.CANCELADA
              AND r.status <> mx.petstyle.modules.reservation.model.ReservationStatus.NO_SHOW
              AND (:ignoreId IS NULL OR r.id <> :ignoreId)
              AND r.startAt < :endAt
              AND r.endAt   > :startAt
            """)
    long countOverlaps(@Param("stationId") Long stationId,
                       @Param("startAt") LocalDateTime startAt,
                       @Param("endAt") LocalDateTime endAt,
                       @Param("ignoreId") Long ignoreId);

    long countByStatus(ReservationStatus status);

    @Query("""
            SELECT r FROM Reservation r
            WHERE r.status = :status
              AND r.startAt < :dayEnd
              AND r.endAt   > :dayStart
            """)
    List<Reservation> findByStatusForDay(@Param("status") ReservationStatus status,
                                         @Param("dayStart") LocalDateTime dayStart,
                                         @Param("dayEnd") LocalDateTime dayEnd);

    @Query("""
            SELECT DISTINCT r FROM Reservation r
            JOIN FETCH r.pet p
            JOIN FETCH p.tutor
            JOIN FETCH r.station
            JOIN FETCH r.stylist
            LEFT JOIN FETCH r.basePackage
            LEFT JOIN FETCH r.baseService
            LEFT JOIN FETCH r.addons a
            LEFT JOIN FETCH a.service
            WHERE r.startAt >= :from AND r.startAt < :to
            ORDER BY r.startAt DESC
            """)
    List<Reservation> findBetweenOrderDesc(@Param("from") LocalDateTime from,
                                           @Param("to") LocalDateTime to);

    /**
     * Carga la reservacion + relaciones + stages ordenados para el detalle
     * de tracking y para las mutaciones del TrackingService.
     */
    @Query("""
            SELECT r FROM Reservation r
            JOIN FETCH r.pet p
            JOIN FETCH p.tutor
            JOIN FETCH r.station
            JOIN FETCH r.stylist
            LEFT JOIN FETCH r.basePackage
            LEFT JOIN FETCH r.baseService
            LEFT JOIN FETCH r.stages st
            WHERE r.id = :id
            """)
    Optional<Reservation> findByIdForTracking(@Param("id") Long id);

    /**
     * Tablero Kanban: solo reservaciones activas del dia (no canceladas,
     * no-show ni ya entregadas). Precarga stages y relaciones para la UI.
     */
    @Query("""
            SELECT DISTINCT r FROM Reservation r
            JOIN FETCH r.pet p
            JOIN FETCH p.tutor
            JOIN FETCH r.station
            JOIN FETCH r.stylist
            LEFT JOIN FETCH r.basePackage
            LEFT JOIN FETCH r.baseService
            LEFT JOIN FETCH r.stages st
            WHERE r.startAt < :dayEnd AND r.endAt > :dayStart
              AND r.status NOT IN (
                mx.petstyle.modules.reservation.model.ReservationStatus.CANCELADA,
                mx.petstyle.modules.reservation.model.ReservationStatus.NO_SHOW,
                mx.petstyle.modules.reservation.model.ReservationStatus.ENTREGADA
              )
            ORDER BY r.startAt ASC
            """)
    List<Reservation> findForTrackingBoard(@Param("dayStart") LocalDateTime dayStart,
                                           @Param("dayEnd") LocalDateTime dayEnd);

    @Query("""
            SELECT st FROM mx.petstyle.modules.stage.model.ReservationStage st
            JOIN FETCH st.reservation r
            LEFT JOIN FETCH r.stages
            WHERE st.id = :id
            """)
    Optional<ReservationStage> findStageById(@Param("id") Long id);

    /**
     * Conteo de reservaciones activas cuyo inicio cae en el rango [from, to).
     * Excluye canceladas y no-show (no cuentan como vendidas).
     */
    @Query("""
            SELECT COUNT(r) FROM Reservation r
            WHERE r.startAt >= :from AND r.startAt < :to
              AND r.status NOT IN (
                mx.petstyle.modules.reservation.model.ReservationStatus.CANCELADA,
                mx.petstyle.modules.reservation.model.ReservationStatus.NO_SHOW
              )
            """)
    long countActiveStartingBetween(@Param("from") LocalDateTime from,
                                    @Param("to") LocalDateTime to);

    /**
     * Suma de totalCents de reservaciones activas en el rango [from, to).
     * Devuelve null si no hay filas (lo manejamos como 0 en el service).
     */
    @Query("""
            SELECT COALESCE(SUM(r.totalCents), 0) FROM Reservation r
            WHERE r.startAt >= :from AND r.startAt < :to
              AND r.status NOT IN (
                mx.petstyle.modules.reservation.model.ReservationStatus.CANCELADA,
                mx.petstyle.modules.reservation.model.ReservationStatus.NO_SHOW
              )
            """)
    long sumRevenueStartingBetween(@Param("from") LocalDateTime from,
                                   @Param("to") LocalDateTime to);

    /**
     * Paquetes mas vendidos en el rango [from, to). Solo reservaciones cuyo
     * base es un paquete (no servicio suelto); excluye canceladas y no-show.
     */
    @Query("""
            SELECT new mx.petstyle.modules.dashboard.dto.PopularPackageRow(
                p.id,
                p.name,
                p.label,
                COUNT(r),
                COALESCE(SUM(r.totalCents), 0)
            )
            FROM Reservation r
            JOIN r.basePackage p
            WHERE r.startAt >= :from AND r.startAt < :to
              AND r.status NOT IN (
                mx.petstyle.modules.reservation.model.ReservationStatus.CANCELADA,
                mx.petstyle.modules.reservation.model.ReservationStatus.NO_SHOW
              )
            GROUP BY p.id, p.name, p.label
            ORDER BY COUNT(r) DESC
            """)
    List<PopularPackageRow> findPopularPackagesBetween(@Param("from") LocalDateTime from,
                                                       @Param("to") LocalDateTime to,
                                                       Pageable pageable);
}
