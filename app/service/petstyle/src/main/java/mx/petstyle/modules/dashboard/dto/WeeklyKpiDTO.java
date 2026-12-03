package mx.petstyle.modules.dashboard.dto;

/**
 * KPI con comparacion semana actual vs semana previa. Los ultimos 7 dias
 * contando hasta la fecha de referencia conforman "esta semana"; los 7
 * anteriores a esos, "la semana pasada".
 */
public record WeeklyKpiDTO(
        long thisWeekReservations,
        long lastWeekReservations,
        long thisWeekRevenueCents,
        long lastWeekRevenueCents,
        Integer reservationDeltaPct,
        Integer revenueDeltaPct
) {
    public static Integer deltaPct(long current, long previous) {
        if (previous == 0) {
            return current == 0 ? 0 : null;
        }
        return (int) Math.round(100.0 * (current - previous) / previous);
    }
}
