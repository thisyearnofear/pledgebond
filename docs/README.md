# PledgeBond Documentation

> **Read first:** [NEXT_STEPS.md](./NEXT_STEPS.md) is the active execution
> roadmap. [VISION.md](./VISION.md) is the product source of truth. Everything
> else is reference, supporting material, or historical background.

PledgeBond is a liquidity rail for hackathon winners — paid in hours, not 90 days.
A confirmed win becomes a dated public claim; winners can draw bridge liquidity
against it, sponsors can route verified cohort payouts, and the resulting
payment record becomes the credibility data the market prices.

## Documentation map

### Active operating documents

| Document | Use |
|---|---|
| [NEXT_STEPS.md](./NEXT_STEPS.md) | Current priorities, status truth table, decision gates, and metrics |
| [VISION.md](./VISION.md) | Product thesis, wedge, two-pool separation, credibility model, non-goals |
| [SPONSOR_OUTREACH.md](./SPONSOR_OUTREACH.md) | Sponsor validation pitch, qualification rubric, discovery questions, outreach copy |
| [SPONSOR_LEADS.md](./SPONSOR_LEADS.md) | Initial unqualified sponsor lead list with public signals and unknowns |
| [OUTREACH_DRAFTS.md](./OUTREACH_DRAFTS.md) | Ready-to-send outreach messages per lead; requires founder identity + approval before sending |
| [MULTIHOPPER_PLAN.md](./MULTIHOPPER_PLAN.md) | MultiHopper opportunity, constraints, build phases, evidence checklist |
| [MONETIZATION_STRATEGY.md](./MONETIZATION_STRATEGY.md) | Fee model, revenue guardrails, open economic questions |
| [GLOSSARY.md](./GLOSSARY.md) | Controlled vocabulary for product and infrastructure terms |

### Reference documents

| Document | Use |
|---|---|
| [API.md](./API.md) | API route reference |
| [SETUP_GUIDE.md](./SETUP_GUIDE.md) | Local setup, wallet, Firebase, and agent-payment setup |
| [DEMO_WALKTHROUGH.md](./DEMO_WALKTHROUGH.md) | End-to-end testnet bridge-loan/market demo |
| [GROWTH.md](./GROWTH.md) | Leaderboard sharing surface and attribution measurement |
| [CHANGELOG.md](./CHANGELOG.md) | Historical implementation log |
| [TORQUE_FRICTION_LOG.md](./TORQUE_FRICTION_LOG.md) | Torque integration notes; supporting analytics only |

### Historical or opportunity-specific submissions

These documents describe prior models, expired hackathon positioning, or
opportunity-specific experiments. They are useful evidence and context, but they
are **not** current product truth unless copied into an active operating document.

- [BUIDL_CTC_2026_SUBMISSION.md](./BUIDL_CTC_2026_SUBMISSION.md)
- [COLOSSEUM_SUBMISSION.md](./COLOSSEUM_SUBMISSION.md)
- [GENLAYER_TANK_SUBMISSION.md](./GENLAYER_TANK_SUBMISSION.md)
- [HACKATHON_ARC.md](./HACKATHON_ARC.md)
- [SOLANA_X402_SUBMISSION.md](./SOLANA_X402_SUBMISSION.md)
- [DEMO_VIDEO.md](./DEMO_VIDEO.md)
- [SIX_STAR_ROADMAP.md](./SIX_STAR_ROADMAP.md) — historical 6★-experience initiative record; its remaining relevant backlog is folded into NEXT_STEPS.md

## Product in one page

1. A builder wins a hackathon.
2. The win is declared/anchored as a public, dated claim.
3. One of two things happens:
   - **Borrower path:** a lender offers a bridge loan against the unpaid prize; the builder accepts, posts collateral, and draws principal net of fee.
   - **Sponsor path:** an organizer/program routes a whole cohort payout through the payout router, producing settlement evidence at once.
4. When payment settles, verification records `paidAt`.
5. The public history of declarations, payment speed, repayment, and defaults becomes the credibility record.
6. Markets and lenders price risk from that record. The platform does not assign reputation and does not underwrite losses.

The current execution focus is the **sponsor path**, because it can create
verified payment history and transaction volume before a liquid borrower/lender
market exists.

## Three kinds of “verification”

Do not collapse these concepts:

| Concept | Question answered | Example |
|---|---|---|
| Claim verification | Was this win/obligation real and correctly attributed? | organizer confirms winner, claim evidence reviewed |
| Transfer verification | Did money actually move to the recipient? | Circle transfer complete, EVM/Solana receipt matches amount/recipient |
| Routing/settlement reconciliation | Did an approved payout campaign route and settle as expected? | route IDs, per-recipient statuses, exceptions, tx signatures |

A settled transfer proves money moved. It does not by itself prove the original
claim was deserved.

## Architecture

```text
/
├── frontend/             # Next.js app
│   └── src/
│       ├── components/   # UI components
│       ├── hooks/        # React hooks
│       ├── lib/          # domain logic, payment middleware, chain helpers
│       ├── pages/        # routes + API routes
│       ├── services/     # integration/service boundaries
│       └── stores/       # useSyncExternalStore app stores
│
├── blockchain/           # Hardhat workspace, Solidity contracts, deploy scripts
├── snap-server/          # Farcaster Snap server
├── scripts/              # operational + seed scripts
└── docs/                 # documentation
```

State management uses the `stores/` tree. The older `contexts/` architecture was
replaced and should not be reintroduced.

## Key frontend routes

| Route | Who | What |
|---|---|---|
| `/` | Everyone | Landing page |
| `/explore` | Everyone | Project discovery |
| `/build` | Builders | Builder dashboard, project submission, loan positions |
| `/back` | Capital providers | Portfolio/discovery workspace |
| `/leaderboard` | Everyone | Builder / capital-provider / hackathon rankings |
| `/payouts` | Sponsors | Payout campaign list + creation |
| `/payouts/[id]` | Sponsors / recipients | Sponsor console; `?wallet=` gives sanitized recipient view |
| `/u/[username]` | Everyone | Public builder portfolio |
| `/admin/winner-claims` | Admins | Winner-claim review |

## Payout-router pipeline

```text
sponsor creates payout campaign
  → recipients and evidence requirements recorded
  → campaign approved under explicit rules
  → route created through MultiHopperService
  → per-recipient settlement reconciled
  → activities/notifications emitted
  → settlement evidence feeds the payout record
```

Important boundaries:

- `MultiHopperService` is the only adapter boundary for MultiHopper.
- `MULTIHOPPER_MOCK=1` is for development/demo.
- Production must fail closed without real credentials/onboarding.
- Funds should remain sponsor-held/non-custodial wherever possible.
- Recipient-facing views are sanitized projections, never raw campaign documents.

## Winner/payout verification pipeline

1. Builder submits a winner claim or payout lead.
2. Claims without evidence do not become public credibility.
3. Daily processing creates/updates claim records where evidence exists.
4. `PayoutVerifierService` checks Circle, EVM, or Solana transfer evidence.
5. Verified payouts can upgrade to `payout_verified` and surface on public leaderboards.
6. Activities such as `winner_verified`, `payout_verified`, `payout_routed`, and `payout_settled` feed notifications.

The leaderboard trust gate excludes pending or evidence-less claims. This is a
credibility control, not just a UX choice.

## Smart contracts

### EVM / Arc

`LiquidityRail` is deployed behind an OpenZeppelin UUPS proxy.
`HackathonRegistry` anchors hackathon winner declarations and payout records.

| Contract | Network | Address |
|---|---|---|
| LiquidityRail v4 (UUPS proxy) | Arc Testnet | `0x3e4290190E6Ae25E0c00f38424B6d23d35F4DDF6` |
| LiquidityRail v4 implementation | Arc Testnet | `0x4BE0227496deA3ED5ed1f64AeeA0f990287b9731` |
| HackathonRegistry | Arc Testnet | `0xa0b15807B30Dd84CcE9334e10c491436b73f9AAc` |
| LiquidityRail v3 legacy proxy | Arc Testnet | `0xa8CB00A09092203Dd3274EBc065845fe034a0d38` |

Because the proxy is upgradeable, `DEFAULT_ADMIN_ROLE` should be a multisig
before real funds are involved. New implementations must preserve storage
layout: append only; never reorder or delete.

### Solana

The legacy Solana credit-line program is retired. Remaining Solana functionality
is limited to payout/transfer verification and explicit opportunity-specific
payment experiments. Do not treat old credit-line documentation as current.

## Integrations

| Integration | Current role | Status |
|---|---|---|
| Circle W3S | server-controlled wallets, USDC operations, webhooks | active infrastructure |
| Arc | EVM liquidity-rail deployment + USDC/x402 environment | testnet active |
| MultiHopper | sponsor payout routing opportunity | mock adapter only; production onboarding incomplete |
| Firebase | auth, Firestore, storage | active infrastructure |
| GitHub | project/builder metadata | active integration |
| Solana RPC | payout transfer verification + payment experiments | active/supporting |
| GenLayer | jury/verification experiment | opportunity-specific supporting surface |
| Torque | analytics/incentive experiment | supporting only |
| QVAC / Featherless / AIsa | AI inference providers | supporting only |

## Setup and checks

```bash
pnpm install
pnpm dev
pnpm blockchain:test
pnpm --filter ./frontend test:run
npx tsc -p frontend --noEmit
```

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for environment and wallet setup.

## License

MIT
