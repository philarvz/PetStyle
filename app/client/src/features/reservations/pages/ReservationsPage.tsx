import { PlaceholderPage } from '@/components/PlaceholderPage';

export function ReservationsPage() {
  return (
    <PlaceholderPage
      title="Reservaciones por estación"
      subtitle="Sábado 21 Nov 2026 · Disponibilidad de mesas de estética y citas confirmadas."
      requirementId="RF-RSV (§5.2)"
      secondaryAction={{ label: 'Confirmar citas' }}
      primaryAction={{ label: '+ Nueva cita' }}
    />
  );
}
