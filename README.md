# Form Builder

Remix v2, PostgreSQL (Prisma), JWT session auth, Tailwind. Optional OpenAI assistant in the admin form editor (Responses API + structured output).

## Stack

Remix · React 18 · TypeScript (strict) · Prisma · Zod · Docker Compose

## Layout

| Path | Role |
|------|------|
| `app/` | Routes, entry, root |
| `src/features/*/{domain,application,infrastructure,ui}` | Bounded features |

## Local setup

1. `pnpm install`
2. `cp .env.example .env` — set `DATABASE_URL` (local Postgres, e.g. port `5432`)
3. `pnpm prisma:migrate --name init` → `pnpm prisma:generate` → `pnpm prisma:seed`
4. `pnpm dev` → http://localhost:3000

## Docker

`docker compose up --build`

## Demo login

`admin@example.com` / `admin123`

## Routes

| URL | Purpose |
|-----|---------|
| `/` | Published forms |
| `/forms/:slug` | Fill form |
| `/login` | Admin |
| `/admin/forms` | CRUD |

## Quality commands

| Command | Purpose |
|---------|---------|
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest |
| `pnpm build` | Production build |

## API

| Endpoint | Body | Notes |
|----------|------|--------|
| `POST /api/forms/create` | `formInputSchema` | Auth |
| `POST /api/forms/update` | `{ id, payload }` | Auth |
| `POST /api/forms/submit` | `{ slug, data }` — `data` keyed by field `id` | Public; persisted payload and JSON response remap keys from field labels (see `mapSubmissionToReadableKeys.ts`) |
| `POST /api/forms/delete` | `{ id }` | Auth |
| `POST /api/ai/generate-field` | `{ prompt, fields }` | Auth; see below |

### `POST /api/ai/generate-field`

Sends `fields` (current `FormField[]`) and `prompt` to OpenAI. Response `operation`: `add` | `update` | `delete` | `delete_all` | `delete_many` | `noop`; optional `field`, `targetFieldId`, `targetFieldIds`, `explanation`.

**Env:** `OPENAI_API_KEY` (required for full behaviour). Optional: `OPENAI_MODEL` (default `gpt-4o-mini`), `OPENAI_RESPONSES_STORE=true`.

**Code:** `src/features/ai/application/aiFieldGeneratorService.ts`, `src/features/ai/domain/aiFormMutationLlmOutput.schema.ts`.
