# Legends MVP — Engineering Guidelines

## Product

Legends MVP is a web application for an autonomous irrigation agency. It lets an agricultural technician register, access a shared demonstration farm, analyze the whole farm or a specific parcel, and receive a traceable irrigation recommendation by email.

The product has one core job: turn parcel and weather data into a safe, explainable irrigation decision and communicate the next action to the technician.

The supported decisions are `regar`, `esperar`, `no_regar`, and `escalar`. The application records diagnoses and recommendations; it must never claim to operate valves, machinery, or real irrigation infrastructure.

For detailed product scope, agent responsibilities, demo data, screens, and deterministic safety rules, read `BUILD_MANUAL.md` before implementing product behavior.

## Stack

Use the same stack as the reference project unless explicitly instructed otherwise:

- Next.js with the App Router
- TypeScript
- React Server Components by default
- Supabase for Postgres and authentication
- `pnpm` for package management
- Vercel-compatible deployment

Do not replace or add major frameworks, providers, or architectural layers without explicit approval.

## Code style

- **HTTP:** always use appropriate HTTP status codes for both success and error cases.
- **API responses:** return `{ success: true, data }` on success and `{ error: string }` on error.
- **File naming:** use kebab-case with the file type or purpose, for example `parcel-card.tsx` and `use-run-status.ts`.
- **Naming:** do not leak providers, formats, or repeated module context into internal identifiers. Prefer concise names such as `getRunStatus` when the surrounding module already provides context.
- **URLs:** do not use trailing slashes on internal URLs, paths, or links.
- **Forms:** never use native browser validation messages. Show custom validation messages from translation files.
- **Accessibility:** ARIA attributes are not required.
- **i18n:** locales are `es` and `ca` only. Do not add `en` or hardcode user-facing strings; define all UI copy in locale translation files.

## Architecture

- **API structure:** use one `route.ts` per resource under `app/api/[resource]/`. Put dynamic resources in `app/api/[resource]/[id]/route.ts`.
- **Route handlers:** limit handlers to authentication, structural input validation, service delegation, and HTTP responses. Move long or shared structural validation into a co-located `validation.ts`.
- **Service layer:** services receive clean, structured input and own domain rules and business logic. Put them in `lib/services/{feature}.ts`.
- **Database layer:** keep database access in `lib/db/`.
- **Domain helpers:** put small reusable helpers in `lib/{resource}/utils.ts`. Use a more specific module name only when the helper group represents a clear concept.
- **External integrations:** place each provider under `lib/integrations/{provider}/`, using `client.ts` for HTTP, authentication, and raw provider shapes; add `service.ts` for orchestration when needed.
- **Data access:** Server Components read through `lib/db/*`. Client Components call internal API routes exclusively through wrappers in `lib/api/*`.
- **Workflow orchestration:** frontend code requests outcomes using explicit workflow and input payloads. Agent planning, specialist delegation, retries, decision aggregation, action creation, and notification belong in backend services—not Client Components.
- **Run traces:** persist each manager and specialist step with structured input, output, evidence, status, latency, and estimated cost. Preserve parent-child relationships between steps.
- **Deterministic safeguards:** implement the critical irrigation and sensor rules from `BUILD_MANUAL.md` in code. Models may explain and plan, but must not override safety checks.
- **DB transactions:** multi-table writes must be atomic. Use Postgres functions written in `plpgsql` through `supabase.rpc(...)`; do not coordinate split writes in route handlers. Prefer `SECURITY INVOKER` and explicit `GRANT EXECUTE`.

## Components

- **Server Components:** prefer Server Components. Add `'use client'` only when hooks, event handlers, or browser APIs are required.
- **Custom hooks:** extract logic to `hooks/use-*.ts` when a `useState` and `useEffect` pair has one clear purpose, stateful logic is shared, or state and handlers form a UI-independent concept.
- **Exports:** use named exports for reusable components and default exports for page-level or single-use components.
- **Component declarations:** do not use `React.FC`; use direct function declarations.
- **Error UI:** use `ErrorMessage` or a project-specific variant such as `RunError` or `ParcelError`. Do not create ad hoc inline error UI.
- **Types:** define domain types in `types/` and avoid `any`.
- **Imports:** use the `@/` alias for internal modules and `import type` for type-only imports.

## Security

- **Environment variables:** expose only client-safe values through `NEXT_PUBLIC_*`.
- **Authorization:** verify identity and ownership before reading or mutating protected resources.
- **Shared demo farm:** access to the shared farm must be assigned server-side after authentication. Never trust a client-supplied `farmId`, `userId`, or ownership claim.
- **Input validation:** validate and sanitize every user input on the server before database or external-provider calls.
- **XSS:** never pass unsanitized input to `dangerouslySetInnerHTML`.
- **API errors:** never expose stack traces, prompts, secrets, provider responses, or internal details. Use short generic messages such as `"Internal server error"` and `"Unauthorized"`. Structured `409` or `422` errors may include only the domain data required for recovery.
- **Authentication in pages:** call `supabase.auth.getUser()` and redirect unauthenticated users to `/{locale}/login`.
- **Email privacy:** use a technician's email only for the execution they requested. Clearly disclose this before sending and never expose recipients in run data visible to other users.
- **Operational claims:** never report that physical irrigation occurred. A completed action means the recommendation was recorded and, where applicable, communicated.

## Domain rules

The following rules are enforced deterministically in backend code:

1. Escalate when an essential reading is missing.
2. Escalate a sensor anomaly when moisture changes by more than 20 percentage points in less than one hour.
3. Recommend irrigation when moisture is below the minimum and forecast rain is below the configured threshold.
4. Recommend waiting and schedule a review when forecast rain exceeds the configured threshold.
5. Never claim that machinery or valves were activated.
6. Every notification email includes the parcel, evidence, decision, explanation, and next step.

## Workflow

- Read `BUILD_MANUAL.md` before implementing or changing product behavior.
- Keep the MVP focused on the shared demonstration farm and the irrigation-decision workflow.
- Add or update evaluation cases whenever decision logic, agent routing, or safeguards change.
- Verify that normal, rain-delay, healthy, missing-data, and anomalous-sensor cases remain covered.
- Run `pnpm tsc --noEmit` before pushing. Vercel type-checks every build, and failures block deployment.
