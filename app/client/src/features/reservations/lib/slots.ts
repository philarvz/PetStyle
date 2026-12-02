import type { Reservation, Station } from '../types';

/**
 * Convierte "HH:mm:ss" (LocalTime del backend) en minutos desde medianoche.
 */
function parseLocalTime(hhmmss: string): number {
  const [h, m] = hhmmss.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Minutos desde medianoche de un ISO datetime, interpretado como hora local
 * (el backend guarda LocalDateTime sin zona, Vite recibe "2026-12-02T09:30:00"
 * que `new Date` interpreta como local — justo lo que la UI necesita).
 */
function minutesFromLocalIso(iso: string): number {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

export type SlotItem =
  | { kind: 'reservation'; startMin: number; endMin: number; reservation: Reservation }
  | { kind: 'free'; startMin: number; endMin: number };

/**
 * Para una estacion dada, intercala citas confirmadas con los huecos libres
 * entre su opening_time y closing_time (RF-RSV-04 / RN-09). Los huecos con
 * menos de MIN_FREE minutos se omiten para no saturar la columna.
 */
export function buildStationTimeline(
  station: Station,
  reservationsOfStation: Reservation[],
  minFreeMin = 15,
): SlotItem[] {
  const open = parseLocalTime(station.openingTime);
  const close = parseLocalTime(station.closingTime);

  const sorted = [...reservationsOfStation]
    .map((r) => ({
      r,
      startMin: minutesFromLocalIso(r.startAt),
      endMin: minutesFromLocalIso(r.endAt),
    }))
    .sort((a, b) => a.startMin - b.startMin);

  const items: SlotItem[] = [];
  let cursor = open;
  for (const slot of sorted) {
    if (slot.startMin > cursor && slot.startMin - cursor >= minFreeMin) {
      items.push({ kind: 'free', startMin: cursor, endMin: slot.startMin });
    }
    items.push({
      kind: 'reservation',
      startMin: Math.max(slot.startMin, cursor),
      endMin: slot.endMin,
      reservation: slot.r,
    });
    cursor = Math.max(cursor, slot.endMin);
  }
  if (close - cursor >= minFreeMin) {
    items.push({ kind: 'free', startMin: cursor, endMin: close });
  }
  return items;
}

export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * ISO local sin zona (yyyy-MM-ddTHH:mm:00) a partir de fecha y minutos
 * desde medianoche. Lo usa el formulario para prellenar un espacio libre.
 */
export function toLocalIso(dateIso: string, min: number): string {
  const hh = Math.floor(min / 60);
  const mm = min % 60;
  return `${dateIso}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;
}
