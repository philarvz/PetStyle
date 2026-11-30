import { PlaceholderPage } from '@/components/PlaceholderPage';

export function ClientsPage() {
  return (
    <PlaceholderPage
      title="Directorio de clientes"
      subtitle="Tutores frecuentes, preferencias de corte por mascota y membresías activas."
      requirementId="RF-CLI (§5.7)"
      secondaryAction={{ label: 'Exportar lista' }}
      primaryAction={{ label: '+ Nuevo cliente' }}
    />
  );
}
