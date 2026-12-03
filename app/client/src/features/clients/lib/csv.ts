import { MEMBERSHIP_LABEL } from '../types';
import type { Tutor } from '../types';

function escapeCsv(value: string | null | undefined): string {
  if (value == null) return '';
  const str = String(value);
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

/**
 * Convierte la lista de tutores a CSV (una fila por mascota).
 */
export function tutorsToCsv(tutors: Tutor[]): string {
  const header = [
    'Tutor',
    'Teléfono',
    'Correo',
    'Membresía',
    'Plan habitual',
    'Mascota',
    'Especie',
    'Raza',
    'Fecha nacimiento',
    'Notas',
  ];
  const rows: string[][] = [header];
  for (const t of tutors) {
    if (t.pets.length === 0) {
      rows.push([t.name, t.phone ?? '', t.email ?? '', MEMBERSHIP_LABEL[t.membership], t.habitualPackageName ?? '', '', '', '', '', '']);
      continue;
    }
    for (const p of t.pets) {
      rows.push([
        t.name,
        t.phone ?? '',
        t.email ?? '',
        MEMBERSHIP_LABEL[t.membership],
        t.habitualPackageName ?? '',
        p.name,
        p.species,
        p.breed ?? '',
        p.birthDate ?? '',
        p.careNotes ?? '',
      ]);
    }
  }
  return rows.map((r) => r.map(escapeCsv).join(',')).join('\n');
}

export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([`﻿${content}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
