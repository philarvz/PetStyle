// Slug opaco para la URL de seguimiento. No es criptografia (el usuario
// no deberia poder adivinar los IDs, pero un atacante decidido podria
// decodear el esquema). El objetivo es evitar que la URL revele el
// codigo RES-XXXX ni el ID numerico consecutivo, para que un enlace
// compartido no delate cuantas reservaciones existen ni el patron.
//
// Encode: id (entero positivo) → 6 caracteres [sin vocales / caracteres
// confundibles]. XOR con una semilla fija dispersa los valores.
//
// Decode: inverso. Devuelve null si el slug no decodea a un entero
// positivo valido, para que el detail redirija a 404 en vez de pedir
// una reserva basura al backend.

const ALPHABET = 'BCDFGHJKLMNPQRSTVWXZbcdfghjkmnpqrstvwxz23456789';
const BASE = ALPHABET.length;
const SALT = 0x9e3779b1; // constante tipo-golden-ratio; estable para ida y vuelta
const LENGTH = 6;

export function encodeTrackingSlug(id: number): string {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('encodeTrackingSlug espera un entero positivo');
  }
  let n = (id ^ SALT) >>> 0;
  let s = '';
  for (let i = 0; i < LENGTH; i++) {
    s += ALPHABET[n % BASE];
    n = Math.floor(n / BASE);
  }
  return s;
}

export function decodeTrackingSlug(slug: string | undefined | null): number | null {
  if (!slug || slug.length !== LENGTH) return null;
  let n = 0;
  for (let i = LENGTH - 1; i >= 0; i--) {
    const idx = ALPHABET.indexOf(slug[i]);
    if (idx < 0) return null;
    n = n * BASE + idx;
  }
  const id = (n ^ SALT) >>> 0;
  if (id === 0) return null;
  return id;
}
