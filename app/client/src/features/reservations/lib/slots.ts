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

export type BuildTimelineOptions = {
  minFreeMin?: number;
  /**
   * Minutos desde medianoche de la hora actual. Si se pasa, los huecos libres
   * cuyo rango ya haya pasado se omiten y los que arrancaron antes de ahora
   * se recortan para empezar justo en `nowMin`. Para fechas futuras se debe
   * pasar `null`/`undefined`.
   */
  nowMin?: number | null;
  /**
   * Si la fecha visible ya quedó en el pasado (ayer o antes), no tiene
   * sentido mostrar huecos libres: solo se devuelven las reservaciones.
   */
  isPastDay?: boolean;
};

/**
 * Para una estacion dada, intercala citas confirmadas con los huecos libres
 * entre su opening_time y closing_time (RF-RSV-04 / RN-09). Los huecos con
 * menos de MIN_FREE minutos se omiten para no saturar la columna.
 *
 * Cuando se mira el dia de hoy (`nowMin` definido) los huecos que ya pasaron
 * se filtran y los que estan en curso se recortan al momento actual, para que
 * no se ofrezcan horarios que ya no se pueden agendar.
 */
export function buildStationTimeline(
  station: Station,
  reservationsOfStation: Reservation[],
  opts: BuildTimelineOptions | number = {},
): SlotItem[] {
  const options: BuildTimelineOptions =
    typeof opts === 'number' ? { minFreeMin: opts } : opts;
  const minFreeMin = options.minFreeMin ?? 15;
  const nowMin = options.nowMin ?? null;
  const isPastDay = options.isPastDay ?? false;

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
      pushFree(items, cursor, slot.startMin, minFreeMin, nowMin, isPastDay);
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
    pushFree(items, cursor, close, minFreeMin, nowMin, isPastDay);
  }
  return items;
}

function pushFree(
  items: SlotItem[],
  startMin: number,
  endMin: number,
  minFreeMin: number,
  nowMin: number | null,
  isPastDay: boolean,
) {
  if (isPastDay) return;
  if (nowMin == null) {
    items.push({ kind: 'free', startMin, endMin });
    return;
  }
  if (endMin <= nowMin) return;
  const effectiveStart = Math.max(startMin, nowMin);
  if (endMin - effectiveStart < minFreeMin) return;
  items.push({ kind: 'free', startMin: effectiveStart, endMin });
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
