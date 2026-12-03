package mx.petstyle.modules.dashboard.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Snapshot que alimenta el panel principal. Se recalcula por peticion:
 * conteos, ocupacion, ingresos, progreso, variacion semanal y top de
 * paquetes con lo que haya en la BD al momento de consultar.
 */
public record DashboardSummaryDTO(
        LocalDate date,
        int reservationsTotal,
        int pendingCount,
        int inProgressCount,
        int readyCount,
        int deliveredCount,
        int canceledCount,
        long revenueCents,
        int occupancyPct,
        int avgProgressPct,
        WeeklyKpiDTO weekly,
        List<DashboardReservationRow> tracking,
        List<PopularPackageRow> popularPackages
) {
}
