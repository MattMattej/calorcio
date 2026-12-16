export const COOKIE = "calorcio_auth";

/** Token que se guarda en la cookie: hash de la contraseña (no la contraseña en sí). */
export async function tokenPara(password: string) {
  const data = new TextEncoder().encode(`calorcio:${password}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function autorizado(cookie: string | undefined) {
  const pass = process.env.APP_PASSWORD;
  if (!pass) return true; // sin contraseña configurada: app abierta (uso local)
  if (!cookie) return false;
  return cookie === (await tokenPara(pass));
}
