import { PlaceholderPage } from '@/components/PlaceholderPage';

export function TrackingBoardPage() {
  return (
    <PlaceholderPage
      title="Listado de seguimientos"
      subtitle="Tablero en vivo por estación de estética, tiempo restante y aviso de entrega a tutores."
      requirementId="RF-TRK (§5.5)"
      secondaryAction={{ label: 'Avisar entregas' }}
      primaryAction={{ label: '+ Registrar ingreso' }}
    />
  );
}
