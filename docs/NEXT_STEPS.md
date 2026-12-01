# Next Steps — Operating Roadmap

> **Status:** active execution source of truth. Product invariants live in
> [VISION.md](./VISION.md); challenge-specific detail lives in
> [MULTIHOPPER_PLAN.md](./MULTIHOPPER_PLAN.md). Historical roadmaps and hackathon
> submissions are background only.
>
> Last updated: 2026-12-01.

## Current thesis

The fastest path to the credit market is **sponsor-first payout routing**:

1. help an organizer, grant program, or funded sponsor pay a real cohort,
2. verify and reconcile the payout,
3. write durable `paidAt` evidence,
4. use that payment record to recruit lenders and pilot bridge loans,
5. open broader markets only after real payment history exists.

This sequence is deliberately narrower than “build the whole liquidity rail.”
The immediate question is not whether the full vision is compelling. It is:

> **Can PledgeBond move real prize/grant money for one sponsor and prove that it moved?**

## Repository status truth table

| Surface | Current status | What is true today | Next gap |
|---|---|---|---|
| `LiquidityRail` + `HackathonRegistry` | Deployed on Arc testnet | v4 builder-consent lifecycle exists; contract tests and demo scripts cover the lifecycle | mainnet readiness, multisig/admin posture, legal/regulatory read, audit |
| Bridge-loan UX | Built for testnet/demo | lenders can propose terms; builders can accept offers and draw against anchored wins | first controlled pilot with a real winner/lender |
| Payout campaign model/API/UI | Built | `/payouts` campaign CRUD, approval state machine, route status, recipient projection, notifications | production-hardening based on a real sponsor workflow |
| MultiHopper adapter | Mock-only | `MultiHopperService` is a single server-side boundary with deterministic mock routes; onboarding is confirmed self-serve (dev dashboard keys, API key = integration identifier, atomic on-chain 50/50 fee split — see MULTIHOPPER_PLAN "Confirmed integration facts") | real adapter implementation against the documented API + a devnet end-to-end validation run |
| Volume ledger / reconciliation report | Not built | challenge evidence requirements are documented but no machine-readable export exists | schema + export for principal, fees, route IDs, signatures, recipients, exclusions, business purpose |
| Payout verification | Partially built | Circle, EVM, and Solana transfer verification paths exist | consistent evidence model across claim verification, transfer verification, and routed settlement |
| Winner verification + leaderboard | Built | verified claims can surface publicly after trust gates | data quality depends on real verified payout volume |
| Sharing/growth loop | Instrumented | OG cards, referral attribution, K-factor worksheet exist | worth optimizing only after the leaderboard contains meaningful payout truth |
| AI agents | Supporting infrastructure | scout/analysis/verification surfaces exist; x402/Solana payment work is opportunity-specific | keep subordinate to payout verification and sponsor workflow needs |
| Organizer self-serve | Not built | admin/manual processes dominate today | build only after the first design partner clarifies the workflow |

## Priority sequence

### P0 — validate a real payout sponsor

The immediate work is business validation plus production onboarding, not more
feature surface.

1. Confirm MultiHopper production onboarding requirements:
   - whether the challenge measurement window is still open — public sources conflict as of 2026-12-01,
   - real API endpoints and authentication,
   - registered integration identifier process,
   - supported assets/routes/recipient counts,
   - qualifying-volume rules and measurement window,
   - percentage-fee collection mechanics,
   - compliance/screening expectations.
2. Build a sponsor lead list across hackathon organizers, grant programs,
   accelerators, OSS funding programs, and agent-work/bounty sponsors — the
   initial unqualified list lives in [SPONSOR_LEADS.md](./SPONSOR_LEADS.md).
3. Run outreach using the narrow operational pitch in
   [SPONSOR_OUTREACH.md](./SPONSOR_OUTREACH.md).
4. Secure one design partner with a dated payout obligation and a credible path
   to $100k+ volume.
5. Freeze the first campaign scope: one sponsor, one cohort, one asset, one
   settlement window, explicit evidence requirements.

### P1 — build only what the first campaign requires

Once a sponsor and production onboarding path exist:

- implement the real `MultiHopperService` adapter behind the existing boundary,
- add the machine-readable volume ledger and reconciliation export,
- add recipient import/review tooling needed for the first cohort,
- write an operator runbook for approval, routing, exception handling, and reconciliation,
- test failure paths before moving real funds,
- keep funds sponsor-held/non-custodial wherever possible.

Do not build a general payout marketplace before the first real campaign.

### P2 — use real payout history to pilot the credit rail

After at least one real payout cohort or equivalent verified payment history:

- recruit one lender and one verified winner for a controlled bridge-loan pilot,
- keep the pilot small enough to operate manually,
- complete the regulatory characterization read before mainnet lending,
- move upgrade/admin authority to a multisig before real user funds,
- treat market fees and broad bettor acquisition as later work.

### P3 — scale supporting loops only after proof

Only after real payout truth exists:

- optimize leaderboard sharing and K-factor,
- productize “Get Paid Today” end to end,
- build organizer self-serve/dashboard workflows,
- invest in AI-agent polish where it improves verification or sponsor operations,
- address Firestore/cache/rate-limit scale bottlenecks.

## Decision gates

| Gate | Question | If yes | If no |
|---|---|---|---|
| MultiHopper onboarding | Is there a concrete production API/onboarding path, and is the challenge measurement window actually open? | implement the real adapter if either challenge or independent sponsor demand justifies it | do not keep building against assumptions; consider direct payout verification/routing outside the challenge |
| Sponsor demand | Do we have a credible design partner with dated payout volume? | scope the first campaign | do not submit to the challenge; continue only if non-challenge customer demand exists |
| Volume qualification | Is $100k+ qualifying volume plausible in the measurement window? | preserve evidence and pursue submission | treat MultiHopper as a possible integration, not the strategy itself |
| First campaign readiness | Can we run one cohort with manual operational support? | run the pilot | narrow scope further; do not automate unknown workflow |
| Bridge-loan mainnet | Are legal, multisig, oracle/quorum, and audit requirements satisfied? | consider a controlled mainnet pilot | keep loans on testnet/demo |

## First-campaign acceptance criteria

A first campaign counts as real only if it has:

- a named sponsor with a genuine business obligation,
- a non-circular recipient set,
- documented business purpose,
- recipient consent/verification appropriate to the flow,
- real mainnet settlement evidence,
- route IDs and transaction signatures,
- fee/principal reconciliation,
- explicit treatment of failed, refunded, discounted, or excluded transfers,
- a sponsor-facing reconciliation report,
- recipient-facing status that does not expose sponsor-private data.

## Metrics that matter

| Metric | Why |
|---|---|
| Time-to-cash | North Star: does this rail reduce the wait for confirmed winners? |
| Qualifying/full-fee routed volume | determines MultiHopper challenge viability and revenue share |
| Distinct recipients paid | measures cohort reach |
| Approval-to-settlement time | operational quality of the payout router |
| Settlement success rate | reliability of routing and recipient data |
| Exception/failure rate | operational risk and support burden |
| Verified `paidAt` records written | compounding data moat |
| Repeat sponsor intent | strongest early signal of real utility |
| Bridge-loan pilot conversion | whether winners will actually pay for speed |

## Immediate checklist

- [x] Research MultiHopper production onboarding — done 2026-12-01: self-serve keys, atomic revenue share, multi-destination shape all documented in MULTIHOPPER_PLAN.md.
- [x] Build the initial sponsor lead list — done: [SPONSOR_LEADS.md](./SPONSOR_LEADS.md).
- [x] Draft outreach messages — done: [OUTREACH_DRAFTS.md](./OUTREACH_DRAFTS.md), awaiting founder identity + approval to send.
- [ ] Send the MultiHopper rules-clarification message (builder chat first).
- [ ] Send Colosseum outreach — timing-sensitive, World's Fair winners are in the payout window now.
- [ ] Send Encode Club outreach — Solana Hackathon 2026 payouts in flight now.
- [ ] Create devnet MultiHopper keys and validate the real API shape end-to-end through `MultiHopperService`.
- [ ] Draft the first-campaign operator runbook.
- [ ] Define the volume-ledger schema, leaving adapter-specific fields provisional.
- [ ] Decide challenge go/no-go from evidence, not hope.

## Explicitly not the focus right now

- tokenization,
- generalized project discovery,
- admin-assigned reputation or scoring,
- broad payout marketplace automation,
- growth-copy optimization before credible data exists,
- mainnet loans before legal/security gates are cleared.
