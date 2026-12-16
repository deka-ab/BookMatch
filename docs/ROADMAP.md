# BookMatch – roadmap

Målet for MVP-en er at hele brukerreisen fungerer:
**onboarding → lagre preferanser → hente bøker → matche → vise anbefalinger → feedback**.

Hver økt tar 2–3 timer og har ett konkret resultat. Avslutt hver økt med 5 minutter der du forklarer høyt
*hva du bygde, hvorfor du valgte den løsningen og hva alternativet var*.

## MVP

- [x] Lagre onboarding-valg for anonym demobruker (cookie `bm_demo` → `User.demoKey`)
- [ ] **Økt 0:** Les og forklar `lib/demo-user.ts` og `app/onboarding/actions.ts`. Merge `feature/save-onboarding` og push. Legg `generated/` og `.next/` i ESLint `ignores`.
  *Lærer:* server vs. client components, server actions, cookies, transaksjoner
- [ ] **Økt 1:** `getWork()` i `lib/open-library.ts` og `description` på `Book` (migrasjon)
  *Lærer:* typing av eksterne API-svar, Prisma-migrasjoner
- [ ] **Økt 2:** Kobling fra Open Library-emner til interesser, og seed som fyller `InterestBook`
  *Lærer:* datamodellering, idempotent seed
- [ ] **Økt 3:** `lib/recommend.ts` med `scoreBook()` som returnerer score og grunner
  *Lærer:* rene funksjoner, å skille domenelogikk fra resten
- [ ] **Økt 4:** Vitest-oppsett og tester for `scoreBook`
  *Lærer:* enhetstesting, å skrive tester først
- [ ] **Økt 5:** `getRecommendations(userId)` som henter kandidater effektivt
  *Lærer:* Prisma `include`/`select`, N+1-problemet
- [ ] **Økt 6:** `/recommendations` som server component, og `BookCard` med «hvorfor denne boken»
  *Lærer:* rendering på serveren, komponentdesign
- [ ] **Økt 7:** Bokside `/books/[id]`
  *Lærer:* dynamiske ruter, `notFound()`
- [ ] **Økt 8:** `UserBook` (WANT_TO_READ / READING / READ) og dislike-actions
  *Lærer:* enums, autorisasjon (kun egne data)
- [ ] **Økt 9:** Feedback påvirker scoren
  *Lærer:* feedback-løkke
- [ ] **Økt 10:** README med arkitekturskisse, og GitHub Actions (lint, typecheck, test, build)
  *Lærer:* CI
- [ ] **Økt 11:** Deploy til Vercel
  *Lærer:* miljøvariabler, produksjon vs. utvikling

## Etter MVP – fase 7: trender

- [ ] **Økt 12:** YouTube Data API: Google Cloud-prosjekt, API-nøkkel, `lib/youtube.ts`, `BookVideo`-tabell som cache, og BookTube-anmeldelser på boksiden (`youtube-nocookie.com`)
  *Lærer:* API-nøkler, kvoter (søk = 100 av 10 000 enheter per dag), caching. Les YouTube Developer Policies om lagring av data før du designer cachen.
- [ ] **Økt 13:** Kuratert liste over BookTube-kanaler. Hent opplastinger med `playlistItems` (1 enhet) og match mot bøker i databasen, som gir `BookTrend`. La RabbitMQ-workeren gjøre jobben.
  *Lærer:* bakgrunnsjobber, hendelsesdrevet arkitektur

## Senere

- Google Books som reserve for beskrivelser og `maturityRating`
- NYT Books API (Young Adult-bestselgere) som trendkilde
- Auth.js: koble demobrukeren til en ekte konto
- AI: temaer fra bokbeskrivelser, embeddings med pgvector, forklaringer
- AWS: SQS og Lambda for workeren, RDS, infrastruktur som kode med CDK
