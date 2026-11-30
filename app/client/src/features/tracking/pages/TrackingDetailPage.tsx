import { useParams } from 'react-router-dom';
import { PlaceholderPage } from '@/components/PlaceholderPage';

export function TrackingDetailPage() {
  const { code } = useParams();
  return (
    <PlaceholderPage
      title={`Seguimiento de cita — ${code ?? 'RES-####'}`}
      subtitle={`Seguimiento / ${code ?? 'RES-####'}`}
      requirementId="RF-TRD (§5.6)"
      secondaryAction={{ label: 'Notificar al tutor' }}
      primaryAction={{ label: '→ Avanzar etapa' }}
    />
  );
}
