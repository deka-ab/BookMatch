"use server";

import { z } from "zod";
import { GENRES, GOALS, INTERESTS } from "@/data";
import { getOrCreateDemoUser } from "@/lib/demo-user";
import { prisma } from "@/lib/prisma";

// Klienten sender bare id-er (f.eks. "gaming"). Alt annet slås opp på serveren,
// så en manipulert forespørsel kan ikke sende inn vilkårlige verdier.
const idsFrom = <T extends { id: string }>(items: readonly T[]) =>
  z
    .array(z.enum(items.map((item) => item.id) as [string, ...string[]]))
    .max(items.length)
    .transform((ids) => [...new Set(ids)]);

const OnboardingSchema = z.object({
  interests: idsFrom(INTERESTS),
  genres: idsFrom(GENRES),
  goals: idsFrom(GOALS),
});

export type OnboardingInput = z.input<typeof OnboardingSchema>;
export type SaveOnboardingResult = { ok: true } | { ok: false; error: string };

// Databasen lagrer navnene (label) som unike verdier, se prisma/seed.ts.
const labelsFor = (items: readonly { id: string; label: string }[], ids: string[]) =>
  items.filter((item) => ids.includes(item.id)).map((item) => item.label);

export async function saveOnboarding(
  input: OnboardingInput,
): Promise<SaveOnboardingResult> {
  const parsed = OnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Ugyldige valg. Prøv igjen." };
  }

  const { interests, genres, goals } = parsed.data;

  try {
    const user = await getOrCreateDemoUser();

    const [interestRows, genreRows, goalRows] = await Promise.all([
      prisma.interest.findMany({
        where: { name: { in: labelsFor(INTERESTS, interests) } },
        select: { interestid: true },
      }),
      prisma.genre.findMany({
        where: { name: { in: labelsFor(GENRES, genres) } },
        select: { genreid: true },
      }),
      prisma.goal.findMany({
        where: { name: { in: labelsFor(GOALS, goals) } },
        select: { goalid: true },
      }),
    ]);

    // Erstatt hele profilen i én transaksjon, slik at onboarding kan kjøres
    // på nytt uten duplikater og uten å etterlate en halvveis lagret profil.
    await prisma.$transaction([
      prisma.hasInterest.deleteMany({ where: { userid: user.userid } }),
      prisma.prefer.deleteMany({ where: { userid: user.userid } }),
      prisma.userGoal.deleteMany({ where: { userid: user.userid } }),
      prisma.hasInterest.createMany({
        data: interestRows.map(({ interestid }) => ({ userid: user.userid, interestid })),
      }),
      prisma.prefer.createMany({
        data: genreRows.map(({ genreid }) => ({ userid: user.userid, genreid })),
      }),
      prisma.userGoal.createMany({
        data: goalRows.map(({ goalid }) => ({ userid: user.userid, goalid })),
      }),
    ]);

    return { ok: true };
  } catch (error) {
    console.error("Kunne ikke lagre onboarding:", error);
    return { ok: false, error: "Noe gikk galt da vi lagret valgene dine." };
  }
}
