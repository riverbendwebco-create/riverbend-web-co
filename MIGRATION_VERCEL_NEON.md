# Plan: move demos and client sites to Vercel, one Neon database per tenant

Status: PROPOSAL, not started. Nothing in this plan has been executed. Needs owner approval before step 1.

This repo is public. Never commit connection strings, API keys, passwords or client personal data. Everything secret goes in Vercel environment variables or the Neon console.

## 1. Goals and hard limits

- Host each demo and each live client site on Vercel, deployed from GitHub.
- Give every tenant (demo or client) its own Neon Postgres database, so one tenant can never read another's data.
- Zero surprise bills. No usage-billed add-on is turned on without a cap and an owner OK.
- Clients keep their own domain at their own registrar. We only ask them to point DNS at Vercel.
- No Supabase in the new setup.

## 2. Current state (checked in the repo, main branch)

- Static site on Render, deployed from `main`. See WEBSITE_BUILD_RULES.md section 2.
- No Supabase, Firebase, Postgres or other database anywhere in the repo (searched all files).
- All data lives in one Google Sheet ("Riverbend Leads") through the Apps Script backend (`apps-script/backend.js`). Tabs include Prospects, Demos, Outreach, Billing, Billing Activity, Restaurant Orders, Restaurant Rewards, Restaurant Consent. Every tenant's rows share that sheet, which is the weakest isolation we have.
- Demo content is static JSON in `demo/data/` (16 files), `demo/data/seeds.json` (77 entries), `demo/info/` (12 folders), plus demos stored in the Sheet's Demos tab.
- Payments and cards are in Square. Card numbers are never stored, only Square IDs. Square stays as is.
- If a deployed copy of a demo is found using Supabase, record where in section 9 before starting.

## 3. Target architecture

| Piece | Choice |
|---|---|
| Hosting | One Vercel project per tenant, connected to that tenant's repo or folder |
| Database | One Neon project per tenant (strongest isolation), scale to zero |
| Secrets | Neon connection string in that tenant's Vercel env vars only |
| Domains | Client adds the DNS records Vercel shows. Both root and www, www redirects to root |
| Payments | Square, unchanged |
| Owner tools (studio, billing, leads, outreach) | Stay on the Apps Script backend until phase 4, then move one tool at a time |

Alternative considered: one Neon project with a schema per tenant. Cheaper, but a bug can cross tenants. Use it only for throwaway demos if the Neon project limit is hit.

## 4. Cost guardrails (verify current pricing before step 1)

- Vercel free Hobby plan is for non-commercial use. Hosting paying clients needs Pro. Budget about $20 per month per seat.
- Turn on Vercel Spend Management with a hard cap and an email alert. No Pro add-ons (analytics, observability, firewall extras) unless approved.
- Neon free plan scales to zero and has a project limit. Count tenants first. If over the limit, move to a paid plan with compute and storage caps set.
- If Neon is added through the Vercel marketplace integration, confirm whether its charges land on the Vercel bill and where the caps are set. Prefer creating Neon projects directly in Neon.
- Create a billing alert in both dashboards. Check both after the first month.

## 5. Tenant inventory (fill in during phase 0)

Demo tenants found in `demo/data/`:

- and-shawarma
- d-and-d-wrecker-roadside
- fat-tuesday-s
- mason-dixon (3 options plus saloon variant, treat as one tenant)
- rollin-ice-cream
- the-holler-inn
- test-restaurant-demo (restaurant ordering demo)
- 5 homepage samples: sample-auto, sample-bar, sample-realtor, sample-restaurant, sample-trade

More demos exist in `demo/info/` and the Sheet's Demos tab. Live client accounts are in the Sheet's Billing tab (not in the repo). Phase 0 produces a table with one row per tenant: name, type (demo or client), source repo or path, domain, current data location, Neon project name, Vercel project name, status.

Naming: Neon project `rb-<tenant-slug>`, Vercel project `rb-<tenant-slug>`.

## 6. Phases

### Phase 0: inventory and approval (no changes)
1. Export the tenant list from the Sheet (Demos and Billing tabs) into a private doc, not this repo.
2. Confirm Vercel plan and Neon plan, set spend caps, record who owns each account.
3. Owner approves this plan.

### Phase 1: pilot with one demo
1. Pick `and-shawarma`. Create `rb-and-shawarma` on Vercel and Neon.
2. Deploy the demo as a static site first. Compare against the Render copy on desktop and phone.
3. Create the tenant's tables in Neon (orders, rewards, consent log if the demo uses them). Schema lives in `db/schema.sql` in this repo, no data in it.
4. Store the connection string only in the Vercel project env vars.
5. Check: page loads, form or order writes to that tenant's Neon database only, Square sandbox still works.

### Phase 2: all demos
1. Repeat phase 1 per demo, one at a time. Keep the Render copy live until each is verified.
2. Move each demo's data from JSON, seeds and the Sheet into its own Neon database. The static JSON stays as a fallback until the database path is proven.
3. Update `demo/index.html` to read from the tenant's own API route instead of the shared Apps Script endpoint.
4. Keep `noindex` and robots.txt blocking on all demo hosts.

### Phase 3: live clients
1. Per client, with their signed agreement on file, create the Vercel project and Neon project.
2. Copy their rows from the Sheet into their database. Verify row counts match before switching.
3. Ask the client to add the DNS records. Copy their existing email records (MX, SPF, DKIM) first and do not touch them.
4. Cut over during a quiet hour. Keep the old host live for 7 days, then remove it.
5. Never take a client site offline or change their domain registration without an owner click, per the existing billing rules.

### Phase 4: owner tools
Move studio, leads, outreach and billing data out of the shared Sheet into an internal Neon project (owner data only, separate from every tenant). Move one tool per release. Billing moves last and needs the 6 billing test suites passing first.

## 7. Security checklist

- [ ] One Neon project and one connection string per tenant. No shared credentials.
- [ ] Connection strings only in Vercel env vars. Rotate any that were ever pasted into chat or a file.
- [ ] Database roles: app role has no DDL rights. Migrations run from a separate role.
- [ ] All queries parameterized. Demo pages keep rendering text with `textContent`.
- [ ] Rate limit and length-cap every form and API route.
- [ ] Rewards and consent records keep their current wording and version tags.
- [ ] No client data, keys or personal addresses committed to this repo.
- [ ] Per-tenant deletion works: removing a client means deleting their Neon project and Vercel project, after handing over a full export.

## 8. Rollback

Each tenant keeps its Render copy and its Sheet rows untouched until 7 days after cutover. Rolling back means pointing DNS back to Render. Nothing is deleted during migration.

## 9. Open questions for the owners

1. Which Vercel and Neon accounts own the projects, and whose card is on them?
2. Is Supabase still plugged into any deployed demo? Where? (None in this repo.)
3. Do we pay for Vercel Pro now, or run demos on a free tier separately from paying clients?
4. How many live client accounts exist, and which have their own domain today?
5. Who approves each client cutover?
