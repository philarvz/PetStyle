import { PlaceholderPage } from '@/components/PlaceholderPage';

export function DashboardPage() {
  return (
    <PlaceholderPage
      title="Panel de estética y spa"
      subtitle="Organiza reservaciones, monitorea cada etapa del servicio y administra paquetes."
      requirementId="RF-DSH (§5.1)"
      secondaryAction={{ label: 'Crear paquete' }}
      primaryAction={{ label: '+ Agendar cita' }}
    />
  );
}
