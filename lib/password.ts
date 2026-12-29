export const MIN_PASSWORD_LENGTH = 15;

export function validatePassword(password: string) {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `La contrasena debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }

  if (!/[A-Z]/.test(password)) {
    return "La contrasena debe incluir al menos una mayuscula.";
  }

  if (!/[^A-Za-z0-9]/.test(password)) {
    return "La contrasena debe incluir al menos un simbolo.";
  }

  return null;
}
