"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { authenticateAdmin, createSession, destroySession } from "@/lib/auth";
import { allowRequest } from "@/lib/review-guard";

const WINDOW_MS = 15 * 60 * 1000;

export async function loginAction(formData: FormData): Promise<{ error?: string }> {
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "E-posta ve şifre gerekli." };
  }

  // Kaba kuvvet koruması: IP başına 10, hesap başına (IP'den bağımsız) 20 deneme / 15 dk.
  // Proxy'nin eklediği son X-Forwarded-For değeri istemci tarafından taklit edilemez.
  const hdrs = await headers();
  const ip =
    hdrs.get("x-forwarded-for")?.split(",").map((x) => x.trim()).filter(Boolean).pop() ||
    hdrs.get("x-real-ip") ||
    "bilinmiyor";
  if (!allowRequest(`login-ip:${ip}`, 10, WINDOW_MS) || !allowRequest(`login-user:${email}`, 20, WINDOW_MS)) {
    return { error: "Çok fazla deneme yapıldı. Lütfen 15 dakika sonra tekrar deneyin." };
  }

  const session = await authenticateAdmin(email, password);
  if (!session) {
    return { error: "Geçersiz e-posta veya şifre." };
  }

  await createSession(session);
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}
