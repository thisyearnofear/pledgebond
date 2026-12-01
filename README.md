# PledgeBond

A liquidity rail for hackathon winners — paid in hours, not 90 days.

A confirmed hackathon win is a real but illiquid receivable. PledgeBond anchors that win, verifies the eventual payout, and uses the resulting public payment history to support two products:

1. **Bridge loans** — winners draw USDC against confirmed unpaid prizes and repay when organizers pay.
2. **Payout routing** — organizers, grant programs, and sponsors route verified cohort payouts while producing reconciliation and settlement evidence.

The current execution focus is **sponsor-first payout routing**, because one real cohort payout creates more verified `paidAt` data and revenue potential than waiting for individual borrowers one at a time. See [`docs/NEXT_STEPS.md`](docs/NEXT_STEPS.md).

## Product model

**Two pools, structurally separate.** This is the load-bearing design decision:

| | Bridge lenders | Bettors |
|---|---|---|
| Believe | The builder repays | The organizer pays out |
| Risk | Credit risk | Speculative, bounded at stake |
| Absorb defaults? | Yes | **Never** |

Bettor capital must never fund a loan. A bettor must never absorb an organizer that simply does not pay — that is not the bet they placed.

**Every loan is either overcollateralized or backed by a first-loss tranche.** That is what makes “the platform never takes risk” true rather than aspirational. There are no multipliers and no platform underwriting.

**Credibility is derived, never assigned.** Coverage rate, time-to-pay, and defaults are computed from public payment history. There is no admin-assigned credit score.

## Repository status

| Surface | Status |
|---|---|
| Liquidity rail contracts | Deployed on Arc testnet; not mainnet production |
| Bridge-loan lifecycle | Built for testnet/demo: anchor, propose, accept, repay/default, resolve |
| Sponsor payout campaigns | Model, API, and UI built |
| MultiHopper integration | Mock adapter only; production onboarding not complete |
| Volume ledger/reconciliation export | Not built yet |
| Payout verification | Circle/EVM/Solana verification paths exist |
| Winner verification + leaderboard | Built, but only as useful as the verified payout data behind it |
| AI agents | Supporting infrastructure; not the core revenue model |

For the active execution sequence and decision gates, read [`docs/NEXT_STEPS.md`](docs/NEXT_STEPS.md).

## Core surfaces

- **Payout Router** — sponsor-side cohort payout campaigns with approval state, recipient status, routing, reconciliation, and exception tracking.
- **Liquidity Rail** — bridge loans against confirmed wins plus markets on whether declared wins will be paid.
- **Payout Verification** — verification of whether prize payments actually settled, using Circle transfer records or chain receipts.
- **Hackathon Leaderboard** — public credibility surface for builders, capital providers, and hackathons, gated so unverified self-attested wins do not surface.
- **AI Agents** — Scout/Verifier/analysis services that support discovery and verification; useful, but secondary to the payout rail.

## Quick start

```bash
pnpm install
pnpm dev
pnpm blockchain:test
```

Frontend checks:

```bash
pnpm --filter ./frontend test:run
pnpm --filter ./frontend build
npx tsc -p frontend --noEmit
```

A single Vitest file:

```bash
cd frontend && npx vitest run src/path/to/file.test.ts
```

### Firebase emulator for local development

```bash
firebase init emulators  # one-time: select Firestore + Auth + Storage
firebase emulators:start
# Set FIRESTORE_EMULATOR_HOST=localhost:8080 and use demo-* project IDs
```

## On-chain deployments

The liquidity rail currently lives on **Arc Testnet** (chain `5042002`, USDC-native gas):

| Contract | Address |
|---|---|
| LiquidityRail v4 (UUPS proxy) | `0x3e4290190E6Ae25E0c00f38424B6d23d35F4DDF6` |
| HackathonRegistry | `0xa0b15807B30Dd84CcE9334e10c491436b73f9AAc` |

The v3 proxy at `0xa8CB00A09092203Dd3274EBc065845fe034a0d38` is legacy state. Deployments are written to `blockchain/deployments/<network>_deployment.json`.

The legacy Solana credit-line program was retired with the liquidity-rail pivot. The remaining Solana surface is payout/transfer verification plus opportunity-specific payment experiments; it is not the retired credit-line product.

## Environment variables

```env
# AI providers
FEATHERLESS_API_KEY=your_featherless_key
OWS_MNEMONIC=your_mnemonic

# Circle / x402
CIRCLE_GATEWAY_WALLET_ADDRESS=0x...
PRIVATE_KEY=0x...
NEXT_PUBLIC_DEMO_MODE=true

# Solana payout verification / payment experiments
NEXT_PUBLIC_SOLANA_RPC_URL=
SOLANA_USDC_MINT=

# Firebase
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
```

MultiHopper server configuration is documented in [`docs/MULTIHOPPER_PLAN.md`](docs/MULTIHOPPER_PLAN.md). Production behavior must fail closed when credentials or onboarding are absent.

## Infrastructure

### Secret management

Secrets are managed through GCP Secret Manager and synced to Vercel:

```bash
GCP Secret Manager → scripts/sync-secrets.sh → Vercel env vars
```

To add or update a secret:

```bash
echo -n "your-value" | gcloud secrets versions add <secret-name> --project=pledgebond --data-file=-
./scripts/sync-secrets.sh
vercel --prod
```

### Circle integration

- Payments API for transfers and webhooks
- W3S developer-controlled wallets for server-side operations
- Webhook endpoint: `/api/circle/webhook`, signed with HMAC-SHA256
- Outbound transfers must use server-controlled wallets only

### Firestore

Composite indexes and rules are deployed for the app's collections. Changes should be deployed explicitly:

```bash
firebase deploy --only firestore:indexes --project=pledgebond
firebase deploy --only firestore:rules --project=pledgebond
```

## Deployment

- **Vercel:** `vercel --prod` (main branch auto-deploys)
- **Firebase hosting:** `firebase deploy --only hosting`
- **Contracts:** see `blockchain/` scripts and [`docs/README.md`](docs/README.md)

## Structure

- `frontend/` — Next.js app, API routes, services, stores, components
- `blockchain/` — Hardhat workspace for the EVM liquidity rail
- `snap-server/` — Farcaster Snap server
- `docs/` — product, execution, API, setup, and historical submission docs
- `scripts/` — operational and seed scripts

## Documentation map

Start here:

1. [`docs/NEXT_STEPS.md`](docs/NEXT_STEPS.md) — active execution priorities and decision gates
2. [`docs/VISION.md`](docs/VISION.md) — product thesis and invariants
3. [`docs/SPONSOR_OUTREACH.md`](docs/SPONSOR_OUTREACH.md) — sponsor validation pitch and lead qualification
4. [`docs/MULTIHOPPER_PLAN.md`](docs/MULTIHOPPER_PLAN.md) — payout-router opportunity and challenge constraints
5. [`docs/MONETIZATION_STRATEGY.md`](docs/MONETIZATION_STRATEGY.md) — fee model and guardrails
6. [`docs/README.md`](docs/README.md) — documentation index and architecture reference

Hackathon submission documents under `docs/` are historical or opportunity-specific background unless explicitly marked otherwise.

## Links

- **Live:** [pledgebond.com](https://pledgebond.com)
- **Mirror:** [pledgebond.vercel.app](https://pledgebond.vercel.app)

## License

MIT
