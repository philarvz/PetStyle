/**
 * Decodifica el claim exp del access token sin validar la firma.
 * Lo usa el AuthProvider para disparar la pantalla "sesion caducada"
 * incluso si el usuario aun no ha hecho una request.
 */
export function readTokenExpiration(token: string | null): number | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '=='.slice(0, (4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000;
    }
    return null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string | null): boolean {
  const exp = readTokenExpiration(token);
  if (exp == null) return false;
  return Date.now() >= exp;
}
