package mx.petstyle.modules.dashboard.service;

import mx.petstyle.modules.dashboard.dto.DashboardReservationRow;
import mx.petstyle.modules.dashboard.dto.DashboardSummaryDTO;
import mx.petstyle.modules.dashboard.dto.PopularPackageRow;
import mx.petstyle.modules.dashboard.dto.WeeklyKpiDTO;
import mx.petstyle.modules.reservation.model.Reservation;
import mx.petstyle.modules.reservation.model.ReservationStatus;
import mx.petstyle.modules.reservation.repository.ReservationRepository;
import mx.petstyle.modules.station.model.Station;
import mx.petstyle.modules.station.repository.StationRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

/**
 * Agrega la informacion que pinta el panel principal:
 * conteos del dia por estado, ocupacion (minutos agendados vs minutos
 * operativos de todas las estaciones activas), ingresos del dia, progreso
 * promedio del seguimiento, ventas de la semana vs la pasada y los
 * paquetes mas vendidos en la ultima semana.
 */
@Service
public class DashboardService {

    private static final int POPULAR_PACKAGES_LIMIT = 5;
    private static final int WEEK_SPAN_DAYS = 7;

    private final ReservationRepository reservationRepository;
    private final StationRepository stationRepository;

    public DashboardService(ReservationRepository reservationRepository,
                            StationRepository stationRepository) {
        this.reservationRepository = reservationRepository;
        this.stationRepository = stationRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDTO summary(LocalDate date) {
        return summary(date, null);
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDTO summary(LocalDate date, Long stylistScope) {
        LocalDate day = date != null ? date : LocalDate.now();
        LocalDateTime dayStart = day.atStartOfDay();
        LocalDateTime dayEnd = day.plusDays(1).atStartOfDay();

        List<Reservation> all = reservationRepository.findForDay(dayStart, dayEnd);
        all.forEach(r -> r.getStages().size());

        List<Reservation> reservations = stylistScope == null
                ? all
                : all.stream()
                        .filter(r -> r.getStylist() != null
                                && stylistScope.equals(r.getStylist().getId()))
                        .toList();

        int pending = countByStatus(reservations, ReservationStatus.PENDIENTE)
                + countByStatus(reservations, ReservationStatus.CONFIRMADA);
        int inProgress = countByStatus(reservations, ReservationStatus.EN_CURSO);
        int ready = countByStatus(reservations, ReservationStatus.LISTA);
        int delivered = countByStatus(reservations, ReservationStatus.ENTREGADA);
        int canceled = countByStatus(reservations, ReservationStatus.CANCELADA)
                + countByStatus(reservations, ReservationStatus.NO_SHOW);

        // Un estilista no ve ingresos ni ocupacion del centro ni comparativos
        // semanales ni top paquetes. Solo su agenda del dia.
        boolean scoped = stylistScope != null;
        long revenue = scoped ? 0L : reservations.stream()
                .filter(r -> r.getStatus() != ReservationStatus.CANCELADA
                        && r.getStatus() != ReservationStatus.NO_SHOW)
                .mapToLong(r -> r.getTotalCents() == null ? 0 : r.getTotalCents())
                .sum();
        int occupancyPct = scoped ? 0 : computeOccupancy(reservations, day);
        int avgProgressPct = computeAverageProgress(reservations);

        List<DashboardReservationRow> tracking = reservations.stream()
                .map(DashboardReservationRow::from)
                .toList();

        WeeklyKpiDTO weekly = scoped
                ? new WeeklyKpiDTO(0, 0, 0, 0, null, null)
                : computeWeeklyKpi(day);
        List<PopularPackageRow> popular = scoped
                ? List.of()
                : computePopularPackages(day);

        return new DashboardSummaryDTO(
                day,
                reservations.size(),
                pending,
                inProgress,
                ready,
                delivered,
                canceled,
                revenue,
                occupancyPct,
                avgProgressPct,
                weekly,
                tracking,
                popular
        );
    }

    private int countByStatus(List<Reservation> reservations, ReservationStatus status) {
        return (int) reservations.stream().filter(r -> r.getStatus() == status).count();
    }

    private int computeOccupancy(List<Reservation> reservations, LocalDate day) {
        long operatingMinutes = stationRepository.findActiveOrdered().stream()
                .mapToLong(DashboardService::stationOperatingMinutes)
                .sum();
        if (operatingMinutes == 0) {
            return 0;
        }

        LocalDateTime dayStart = day.atStartOfDay();
        LocalDateTime dayEnd = day.plusDays(1).atStartOfDay();
        long bookedMinutes = reservations.stream()
                .filter(r -> r.getStatus() != ReservationStatus.CANCELADA
                        && r.getStatus() != ReservationStatus.NO_SHOW)
                .mapToLong(r -> overlapMinutes(r.getStartAt(), r.getEndAt(), dayStart, dayEnd))
                .sum();

        return (int) Math.min(100, Math.round(100.0 * bookedMinutes / operatingMinutes));
    }

    private static long stationOperatingMinutes(Station s) {
        LocalTime open = s.getOpeningTime();
        LocalTime close = s.getClosingTime();
        if (open == null || close == null || !close.isAfter(open)) {
            return 0;
        }
        return Duration.between(open, close).toMinutes();
    }

    private static long overlapMinutes(LocalDateTime startA, LocalDateTime endA,
                                       LocalDateTime startB, LocalDateTime endB) {
        if (startA == null || endA == null) {
            return 0;
        }
        LocalDateTime overlapStart = startA.isAfter(startB) ? startA : startB;
        LocalDateTime overlapEnd = endA.isBefore(endB) ? endA : endB;
        if (!overlapEnd.isAfter(overlapStart)) {
            return 0;
        }
        return Duration.between(overlapStart, overlapEnd).toMinutes();
    }

    private int computeAverageProgress(List<Reservation> reservations) {
        var active = reservations.stream()
                .filter(r -> r.getStatus() != ReservationStatus.CANCELADA
                        && r.getStatus() != ReservationStatus.NO_SHOW)
                .filter(r -> org.hibernate.Hibernate.isInitialized(r.getStages())
                        && !r.getStages().isEmpty())
                .toList();
        if (active.isEmpty()) {
            return 0;
        }
        double sum = active.stream()
                .mapToDouble(r -> {
                    long done = r.getStages().stream()
                            .filter(s -> s.getStatus() == mx.petstyle.modules.stage.model.StageStatus.LISTO)
                            .count();
                    return 100.0 * done / r.getStages().size();
                })
                .sum();
        return (int) Math.round(sum / active.size());
    }

    private WeeklyKpiDTO computeWeeklyKpi(LocalDate day) {
        LocalDateTime thisStart = day.minusDays(WEEK_SPAN_DAYS - 1L).atStartOfDay();
        LocalDateTime thisEnd = day.plusDays(1).atStartOfDay();
        LocalDateTime lastStart = thisStart.minusDays(WEEK_SPAN_DAYS);
        LocalDateTime lastEnd = thisStart;

        long thisWeekCount = reservationRepository.countActiveStartingBetween(thisStart, thisEnd);
        long lastWeekCount = reservationRepository.countActiveStartingBetween(lastStart, lastEnd);
        long thisWeekRevenue = reservationRepository.sumRevenueStartingBetween(thisStart, thisEnd);
        long lastWeekRevenue = reservationRepository.sumRevenueStartingBetween(lastStart, lastEnd);

        return new WeeklyKpiDTO(
                thisWeekCount,
                lastWeekCount,
                thisWeekRevenue,
                lastWeekRevenue,
                WeeklyKpiDTO.deltaPct(thisWeekCount, lastWeekCount),
                WeeklyKpiDTO.deltaPct(thisWeekRevenue, lastWeekRevenue)
        );
    }

    private List<PopularPackageRow> computePopularPackages(LocalDate day) {
        LocalDateTime from = day.minusDays(WEEK_SPAN_DAYS - 1L).atStartOfDay();
        LocalDateTime to = day.plusDays(1).atStartOfDay();
        return reservationRepository.findPopularPackagesBetween(
                from, to, PageRequest.of(0, POPULAR_PACKAGES_LIMIT));
    }
}
