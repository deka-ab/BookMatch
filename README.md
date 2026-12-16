# BookMatch

BookMatch er en app som anbefaler bøker til tenåringer og unge voksne. Anbefalingene bygger ikke bare på sjanger. Appen kombinerer også **interessene** til brukeren (for eksempel gaming eller psykologi), **sjangrene** de liker og **hva de vil ha ut av lesingen** (for eksempel flykte inn i en annen verden eller lære noe nytt).

> **Status:** Under aktiv utvikling. Dette er et hobby- og læringsprosjekt der jeg bygger en hel fullstack-app fra bunnen av. Se [Status](#status) for hva som virker i dag, og [`docs/ROADMAP.md`](docs/ROADMAP.md) for planen videre.

## Teknologi

| Område | Teknologi |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS |
| Backend | Next.js Server Actions og Route Handlers, Zod for validering |
| Database | PostgreSQL og Prisma 7 |
| Bokdata | [Open Library API](https://openlibrary.org/developers/api) |
| Meldingskø | RabbitMQ (`amqplib`) og en egen worker-prosess |

## Arkitektur

```
Nettleser (client components)
  ├─ onboarding/page.tsx ── saveOnboarding() ───────┐   Server Action (POST)
  └─ books-search.tsx ───── GET /api/books/search ──┤   Route Handler
                                                    ▼
Server (Next.js)
  ├─ app/onboarding/actions.ts   validerer input med Zod, lagrer i én transaksjon
  ├─ lib/demo-user.ts            identifiserer brukeren via httpOnly-cookie
  ├─ lib/open-library.ts         adapter mot Open Library
  ├─ lib/prisma.ts               databaseklient
  └─ lib/rabbitmq.ts             publiserer hendelser (BookSaved)
        │                                   │
        ▼                                   ▼
   PostgreSQL                     RabbitMQ ─► worker.ts (bakgrunnsjobber)
```

### Viktige valg

- **Anonym bruker før innlogging.** Første gang noen fullfører onboarding, opprettes en `User` med en tilfeldig `demoKey`. Nøkkelen lagres i en `httpOnly`-cookie med `sameSite: lax`, så JavaScript i nettleseren ikke kan lese den. Hele brukerreisen fungerer dermed uten innlogging, og brukeren kan kobles til en ekte konto når autentisering kommer på plass.
- **Ikke stol på klienten.** Nettleseren sender bare id-er som `"gaming"`. Serveren sjekker dem mot en kjent liste med Zod, og slår selv opp databaseradene.
- **Atomisk lagring.** Onboarding erstatter hele preferanseprofilen i én transaksjon. Den kan derfor kjøres flere ganger uten duplikater, og den etterlater aldri en halvveis lagret profil.
- **Egen bokkatalog.** Bøker fra Open Library lagres i databasen vår. Da kan vi koble dem til egne temaer og tilbakemeldinger uten å være avhengig av at API-et svarer hver gang.
- **Regelbasert motor før AI.** Anbefalingsmotoren starter som en poengmodell man kan teste og forklare. AI kommer som et lag på toppen. Da kan vi måle hva AI faktisk forbedrer.

### Datamodell

Kjernetabellene er `User`, `Book`, `Genre`, `Interest` og `Goal`. Koblingstabellene viser hvem som liker hva og hvilke bøker som hører til hvor:

| Tabell | Kobler sammen |
|---|---|
| `HasInterest` | bruker og interesse |
| `Prefer` | bruker og sjanger |
| `UserGoal` | bruker og lesemål |
| `BelongsTo` | bok og sjanger |
| `InterestBook` | bok og interesse/tema |

Se [`prisma/schema.prisma`](prisma/schema.prisma).

## Status

**Virker i dag**

- [x] Landingsside og onboarding i tre steg (interesser, sjangre, lesemål)
- [x] Onboarding-valg lagres i databasen for en anonym demobruker
- [x] Boksøk mot Open Library gjennom et eget endepunkt, `GET /api/books/search`
- [x] Seed som henter bøker fra Open Library og kobler dem til sjangre
- [x] RabbitMQ-oppsett: en worker som tar imot `BookSaved`-hendelser (publiseringen er ikke koblet til appen ennå)

**Neste steg**

- [ ] Hente bokbeskrivelser og koble emner til interesser
- [ ] Regelbasert anbefalingsmotor som forklarer hvorfor en bok passer, med Vitest-tester
- [ ] Side med anbefalinger, boksider, leseliste og tilbakemelding (like/avvis)
- [ ] AI-drevne anbefalinger: temaer fra bokbeskrivelser, semantisk matching med embeddings (pgvector) og forklaringer
- [ ] Trender fra BookTok og BookTube (kuratert liste og YouTube Data API)
- [ ] CI med GitHub Actions og deploy

Full plan: [`docs/ROADMAP.md`](docs/ROADMAP.md)

## Kom i gang

**Du trenger:** Node.js 20+, en PostgreSQL-database og Docker (for RabbitMQ).

1. Installer avhengighetene:

   ```bash
   npm install
   ```

2. Lag en `.env`-fil i rotmappen:

   ```bash
   DATABASE_URL="postgresql://..."
   RABBITMQ_URL="amqp://bookmatch:localdevpassword@localhost:5672"
   ```

3. Kjør databasemigreringer og seed:

   ```bash
   npx prisma migrate deploy --config prisma7.config.ts
   npm run seed
   ```

4. Start RabbitMQ, appen og eventuelt workeren:

   ```bash
   docker compose up -d          # RabbitMQ (admin-panel på http://localhost:15672)
   npm run dev                   # appen på http://localhost:3000
   npx tsx worker.ts             # worker (valgfritt)
   ```

## Prosjektstruktur

```
app/
  page.tsx                  landingsside
  onboarding/               onboarding-steg og server action
  complete/                 bekreftelse etter onboarding
  recommendations/          anbefalinger (under arbeid)
  api/books/search/         søk mot Open Library
components/                 gjenbrukbare UI-komponenter
data/                       interesser, sjangre og lesemål som vises i onboarding
lib/                        databaseklient, demobruker, Open Library, RabbitMQ
prisma/                     schema, migreringer og seed
worker.ts                   bakgrunnsworker for hendelser fra RabbitMQ
docs/ROADMAP.md             utviklingsplan
```
