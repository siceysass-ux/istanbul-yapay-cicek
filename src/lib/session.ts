import { jwtVerify } from "jose";

// Tanımlı değilse koda gömülü bir anahtar YERİNE süreç başına rastgele anahtar kullanılır:
// oturumlar yeniden başlatmada düşer ama kimse anahtarı tahmin edemez.
const fallbackSecret = globalThis.crypto.getRandomValues(new Uint8Array(48));  // Edge ve Node'da çalışır
let warned = false;

export function getSessionSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (secret) return new TextEncoder().encode(secret);
  if (!warned) {
    warned = true;
    console.warn("[session] SESSION_SECRET tanımlı değil; geçici rastgele anahtar kullanılıyor.");
  }
  return fallbackSecret;
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: string;
}

export const SESSION_COOKIE = "admin-session";

export async function verifySessionToken(
  token: string | undefined
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSessionSecretKey());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}
