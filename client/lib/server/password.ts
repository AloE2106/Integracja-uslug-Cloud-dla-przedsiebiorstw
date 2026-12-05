import "server-only";
import bcrypt from "bcryptjs";

export function validateRegistration(username: unknown, password: unknown) {
  if (typeof username !== "string" || typeof password !== "string") {
    return "Podaj nazwę użytkownika i hasło.";
  }
  if (!/^[\p{L}\p{N}_-]{3,30}$/u.test(username)) {
    return "Nazwa użytkownika: 3–30 znaków, litery/cyfry/_/-.";
  }
  if (password.length < 10 || Buffer.byteLength(password, "utf8") > 72) {
    return "Hasło musi mieć co najmniej 10 znaków i maksymalnie 72 bajty UTF-8.";
  }
  return null;
}

export function normalizeUsername(username: string) {
  return username.trim().toLowerCase();
}

export function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}