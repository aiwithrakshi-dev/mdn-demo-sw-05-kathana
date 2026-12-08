/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const COMMON_PASSWORDS = new Set([
  "password123",
  "1234567890",
  "qwerty1234",
  "admin12345",
  "welcome123",
  "letmein123",
  "iloveyou12",
  "india12345",
  "kathana123",
]);

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 10) return "Password must be at least 10 characters long.";
  if (!/[A-Za-z]/.test(password)) return "Password must contain at least one letter.";
  if (!/[0-9]/.test(password)) return "Password must contain at least one number.";
  if (COMMON_PASSWORDS.has(password.toLowerCase())) return "That password is too common. Choose a stronger one.";
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function getMasterKey(): Buffer {
  const raw = process.env.MASTER_KEY || process.env.SESSION_SECRET || "kathana-mydesignnexus-default-32b-key";
  return crypto.createHash("sha256").update(raw).digest();
}

export function encryptSensitive(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getMasterKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}.${tag.toString("hex")}.${encrypted.toString("hex")}`;
}

export function decryptSensitive(ciphertext: string): string {
  const parts = ciphertext.split(".");
  if (parts.length !== 3) return "[redacted]";
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv("aes-256-gcm", getMasterKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]);
  return decrypted.toString("utf8");
}

export function signWorkerToken(renderId: number): string {
  const exp = Date.now() + 10 * 60 * 1000;
  const payload = `${renderId}.${exp}`;
  const sig = crypto.createHmac("sha256", getMasterKey()).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyWorkerToken(token: string, expectedRenderId: number): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [idStr, expStr, sig] = parts;
  if (Number(idStr) !== expectedRenderId) return false;
  if (Date.now() > Number(expStr)) return false;
  const expected = crypto.createHmac("sha256", getMasterKey()).update(`${idStr}.${expStr}`).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}
