import { PlaceholderPage } from '@/components/PlaceholderPage';

export function PackagesPage() {
  return (
    <PlaceholderPage
      title="Paquetes y servicios"
      subtitle="Configura tarifas, duración por raza y servicios adicionales disponibles para reserva."
      requirementId="RF-PKG (§5.4)"
      secondaryAction={{ label: 'Nuevo servicio' }}
      primaryAction={{ label: '+ Crear paquete' }}
    />
  );
}
