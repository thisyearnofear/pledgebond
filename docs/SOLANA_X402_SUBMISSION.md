# Solana Hackathon Submission — Agent Payments on Solana (x402 + sessions + MPP)

> **Status:** historical or opportunity-specific submission material. It may describe
> prior product models, expired hackathon positioning, or supporting experiments. It is
> not current product truth. Use [VISION.md](./VISION.md) for product direction and
> [NEXT_STEPS.md](./NEXT_STEPS.md) for active execution priorities.

**Projects:** Encode Club Solana Hackathon 2026 · MLH Solana Hackathon (Nov 6–8)
**Track fit:** Encode "Best Use of x402 on Solana" · MLH AI Track / DeFi Track

## What we built

PledgeBond's AI agents (Scout, Verifier, Underwriter) charge per call. Until now
the only rail was EIP-3009 nanopayments on Arc. This submission adds three
Solana-native payment rails behind one API surface:

1. **x402 v2 `exact` scheme** (SVM) — per-call settlement on Solana devnet;
2. **Delegated spend sessions** — one deposit opens a capped, expiring agent
   budget spent signature-free;
3. **MPP** (`Authorization: Payment`) — HTTP-auth payments via Solana Pay Kit.

- `frontend/src/lib/x402/solanaX402.js` — self-facilitated x402 resource server.
  Uses the official `@x402/core` + `@x402/svm` packages: `x402ResourceServer`,
  `x402HTTPResourceServer`, `ExactSvmScheme`, and an in-process
  `x402Facilitator` (self-facilitation is explicitly allowed by the spec).
- `frontend/src/lib/agentPayment.js` — multi-rail middleware. Dispatch order:
  `x-agent-session` (delegated budget) → MPP `Authorization: Payment` → x402
  `PAYMENT-SIGNATURE` → legacy Arc EIP-3009. Unpaid requests get a single 402
  that advertises the x402 `PAYMENT-REQUIRED` header; MPP-preferred clients
  get a spec-shaped `WWW-Authenticate: Payment` challenge instead.
- `frontend/src/services/solanaX402Client.ts` — browser payer. Builds a
  versioned transaction with one SPL `TransferChecked` into the payTo ATA,
  signs it partially with the connected wallet (Phantom/Solflare/Backpack),
  and retries with the base64 `PaymentPayload`.
- `frontend/src/pages/agents.js` — the public Agent API surface (primary nav
  "Agent API", `/x402` redirects here): guided connect → pick-a-rail → call
  flow with live devnet-USDC balance, spend-session management (create /
  status / revoke, persisted per wallet), and a settlement log. Linked from
  the Back → Agents product tab and site footer, so the paid API reads as a
  first-class product surface rather than a demo page.
- `frontend/src/pages/api/devnet/faucet.js` — devnet-only faucet (SOL airdrop
  + devnet-USDC drip, rate-limited, hard-gated to devnet).
- `frontend/scripts/setup-solana-x402-devnet.mjs` — one-command bootstrap:
  generates the facilitator keypair, creates the devnet USDC mint, funds the
  treasury ATA.

### Delegated spend sessions (the "allowance" rail)

x402 is stateless — every call signs. Real agents need a bounded standing
budget. `POST /api/agent/spend-session?usdc=N` takes a one-time x402 deposit
(dynamic price), settles it on-chain to the treasury ATA, and issues a session
secret (`agentSpendSessions` in Firestore) carrying a capped, 7-day-expiring
budget. Agents then call the paid endpoints with `x-agent-session: <id>` —
`withAgentPayment` debits the ledger in a Firestore transaction instead of
requiring a signature per call. Repeat depositors earn a loyalty bonus
(+5%/session, capped +25%). Exhausted/revoked/expired sessions fail closed
with an explicit 402 — never a silent fallback charge.

Settled agent payments are also written to the `activities` collection
(`agent_payment` type) via `logActivity` in `agentPayment.js`, so agent spend
surfaces in the product's activity feed and notification bell alongside
`payout_verified` and milestone events — payments are part of the product's
data model, not a side channel.

This is the pairing Solana's agentic-payments docs describe — x402 per-call +
a standing capped delegation — and no prior x402 hackathon winner shipped it.

### MPP rail (Stripe × Tempo protocol, Solana method)

`frontend/src/lib/paykit.js` + `frontend/src/pages/api/mpp-demo.js` add a
third payment protocol via **`@solana/pay-kit`** — the Solana Foundation's
official SDK covering both x402 and MPP. The same agent endpoints accept
`Authorization: Payment` credentials: unpaid requests get a
`402 + WWW-Authenticate: Payment … method="solana" intent="charge"`
challenge; valid credentials settle an SPL transfer and return a
`Payment-Receipt` header. Browser clients get pay-kit's interactive payment
page for free. MPP settles **canonical devnet USDC**
(`4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`) — pay-kit only settles
named stablecoins — so it runs on a parallel asset to our self-issued demo
mint; both settle to the same treasury.

Note: `upto` (x402 metered scheme) on SVM is a payment-*channel* mechanism
(deposit ceiling + receiver-authorizer vouchers + channel program), not a
numeric meter — scoped as roadmap rather than shipped half-built.

## How the money flows

1. Client calls `GET /api/agent/scout` → `402` + `PAYMENT-REQUIRED`
   (base64 JSON: `scheme: "exact"`, `network: "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1"`,
   `asset` = devnet USDC mint, `payTo` = treasury, `amount` in atomic units,
   `extra.feePayer` = facilitator, `extra.recentBlockhash`).
2. Client builds the tx (feePayer = facilitator, client signs only its own
   slot), retries with `PAYMENT-SIGNATURE`.
3. Server runs `processHTTPRequest` → facilitator `/verify` semantics →
   `/settle`: facilitator adds its fee-payer signature, broadcasts, confirms.
   Payment flow is `upfront` — settlement completes **before** the agent
   handler runs, so no unpaid request is ever served.
4. `PAYMENT-RESPONSE` header echoes the settlement; the Solana signature lands
   in `agentInfo.txHash` of the agent's JSON response.

## Why Solana (not a bolted-on chain)

- Settlement is a real SPL token transfer on Solana devnet — sub-second,
  ~5000 lamports fees, stablecoin-denominated micropayments.
- The facilitator sponsors fees (`extra.feePayer`), so users pay **zero SOL**
  and zero gas — the exact "machine payments" pattern the hackathon prompts ask for.
- PledgeBond already verifies Solana USDC payouts on-chain for its leaderboard
  (`PayoutVerifierService`); this rail extends that to agent commerce.

## Demo

1. `cd frontend && node scripts/setup-solana-x402-devnet.mjs` (once)
2. `pnpm dev` → open `http://localhost:3000/agents` (linked from the main nav
   as "Agent API" and from Back → Agents) — a guided three-step page:
   **① connect & fund** (wallet + faucet, live devnet-USDC balance) →
   **② choose a rail** → **③ call a paid agent**.
3. Rail picker offers all three protocols side by side:
   - **Spend session (recommended):** "Fund $0.50 session" makes one x402
     deposit on-chain, then Scout/Verify/Underwrite calls debit the ledger
     **with no further signatures** — watch budget/spent/remaining update
     live; revoke is one click.
   - **x402 per-call:** toggle to show every call settling its own SPL
     transfer via `PAYMENT-SIGNATURE`.
   - **MPP:** opens `/api/mpp-demo` — Pay Kit's interactive payment page
     (`WWW-Authenticate: Payment` → `Authorization: Payment` →
     `Payment-Receipt`), settling canonical devnet USDC.
4. The transaction log shows which rail paid each call and the settlement
   signature for every on-chain payment.

Verified end-to-end on devnet: deposit tx + per-call settlements confirmed
on-chain; session debits, exhaustion, revocation, expiry, and loyalty bonus
covered by unit tests (agentSpendSession.test.js, 7 cases). MPP challenge
verified live (`402 + WWW-Authenticate: Payment`, `intent="charge"`,
canonical devnet USDC); paid MPP settlement uses pay-kit's official client
flow and canonical USDC from Circle's devnet faucet.

## Submission copy

**Encode Club** — "Best Use of x402 on Solana":
> PledgeBond agent APIs accept x402 `exact` payments on Solana devnet —
> per-call AND as delegated spend sessions: one on-chain deposit opens a
> capped, expiring agent budget spent signature-free via `x-agent-session`,
> with loyalty bonuses for repeat agents — plus an MPP (`Authorization:
> Payment`) rail via Solana Pay Kit for HTTP-auth-style agent payments.
> Self-hosted facilitator (no third party), upfront settlement, devnet USDC
> mint, faucet for judges. Repo + README + 2–4 min video at /agents.

**MLH Solana Hackathon** — AI Track:
> AI agents that hold priced endpoints and get paid per call in USDC on
> Solana — plus delegated spending sessions so agents can operate autonomously
> within a hard budget cap. Machine payments: x402 settlement, sub-cent
> pricing, zero gas for callers, on-chain-verified agent payment history.
> Working product (PledgeBond liquidity rail for hackathon winners).
