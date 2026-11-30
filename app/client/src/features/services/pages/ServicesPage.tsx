import { PlaceholderPage } from '@/components/PlaceholderPage';

export function ServicesPage() {
  return (
    <PlaceholderPage
      title="Catálogo de servicios"
      subtitle="Servicios individuales de estética, higiene y spa disponibles para reserva."
      requirementId="RF-SRV (§5.3)"
      secondaryAction={{ label: 'Ajustar precios' }}
      primaryAction={{ label: '+ Agregar servicio' }}
    />
  );
}
