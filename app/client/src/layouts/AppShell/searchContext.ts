/**
 * El header muestra un buscador contextual (RF-GLB-05). El placeholder
 * cambia por modulo; aqui esta el catalogo.
 */
export const SEARCH_PLACEHOLDERS: Record<string, string> = {
  '/': 'Buscar reserva, mascota o paquete…',
  '/seguimiento': 'Buscar cita, mascota o estilista…',
  '/paquetes': 'Buscar paquete, servicio o tarifa…',
  '/reservaciones': 'Buscar reservacion, estacion o cliente…',
  '/servicios': 'Buscar servicio, duracion o tarifa…',
  '/clientes': 'Buscar cliente, mascota o plan…',
};

export function getSearchPlaceholder(pathname: string): string {
  const base = '/' + (pathname.split('/')[1] ?? '');
  return SEARCH_PLACEHOLDERS[base] ?? SEARCH_PLACEHOLDERS['/'];
}
