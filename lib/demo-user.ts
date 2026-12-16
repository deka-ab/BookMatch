import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

// Anonym demobruker: nettleseren får en tilfeldig nøkkel i en httpOnly-cookie,
// og databasen kobler nøkkelen til en User-rad via User.demoKey.
// Når Auth.js kommer inn, kan denne brukeren knyttes til en ekte konto.
const COOKIE_NAME = "bm_demo";
const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

/** Leser innlogget demobruker. Trygt å kalle fra Server Components. */
export async function getDemoUser() {
  const demoKey = (await cookies()).get(COOKIE_NAME)?.value;
  if (!demoKey) return null;

  return prisma.user.findUnique({ where: { demoKey } });
}

/**
 * Finner demobrukeren, eller oppretter en ny og setter cookien.
 * Kan bare kalles fra Server Actions eller Route Handlers,
 * fordi cookies ikke kan settes mens en side rendres.
 */
export async function getOrCreateDemoUser() {
  const existing = await getDemoUser();
  if (existing) return existing;

  const demoKey = randomUUID();
  const user = await prisma.user.create({ data: { demoKey } });

  (await cookies()).set(COOKIE_NAME, demoKey, {
    httpOnly: true, // JavaScript i nettleseren kan ikke lese den
    secure: process.env.NODE_ENV === "production", // kun HTTPS i produksjon
    sameSite: "lax", // sendes ikke med på forespørsler fra andre nettsteder
    path: "/",
    maxAge: ONE_YEAR_IN_SECONDS,
  });

  return user;
}
