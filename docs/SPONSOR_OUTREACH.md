# Sponsor Outreach — Payout Router Validation

> **Status:** active validation artifact for the sponsor-first payout motion.
> Use it to qualify organizers, grant programs, accelerators, and funded sponsors.
> Do not present the MultiHopper integration as production-complete until it is.

## One-sentence pitch

PledgeBond helps hackathon organizers and grant programs route verified cohort payouts, give recipients a clear status page, reconcile settlement evidence, and build a public record of who pays builders reliably.

## Operational pain we are testing

Sponsors and organizers often have to coordinate payout operations across spreadsheets, wallet addresses, invoices/forms, chain transactions, recipient support, and internal reconciliation. Recipients do not know whether they are approved, queued, paid, or blocked. After payment, there is no durable public evidence that the sponsor paid quickly and correctly.

The pitch is operational, not ideological:

> “You already owe this cohort money. We help you route the payout, track every recipient, preserve evidence, and reconcile exceptions.”

## What the sponsor gets

| Capability | Value |
|---|---|
| Recipient/claim review | Confirm who is owed what before money moves |
| Non-custodial payout routing | Sponsor keeps control of funds; PledgeBond orchestrates and tracks the route |
| Per-recipient status | Recipients can check sanitized status without seeing sponsor-private data |
| Settlement evidence | Route IDs, transaction signatures, timestamps, amounts, and statuses are captured |
| Reconciliation report | Finance/operations can answer who was paid, what failed, and what remains open |
| Exception visibility | Failed/blocked/partial payouts are explicit instead of buried in spreadsheets |
| Public payout truth | Verified payment history can improve the sponsor's reputation with builders |

## What we need from a design partner

A strong first partner has:

- a real obligation to pay a cohort — not synthetic or circular transfers,
- a dated payout window,
- ideally $100k+ total volume,
- multiple recipients,
- a documented business purpose,
- a decision-maker who can approve recipient data and payout timing,
- willingness to share route/transaction evidence privately for reconciliation,
- willingness to give feedback within one payout cycle.

## Qualification rubric

Score each lead from 0–2 on each dimension. Prioritize leads scoring 10+.

| Dimension | 0 | 1 | 2 |
|---|---|---|---|
| Volume | <$25k or unknown | $25k–$100k | $100k+ plausible |
| Timing | no date | next 1–2 months | dated payout in current measurement window |
| Recipient count | one or unclear | small cohort | meaningful cohort/batch |
| Decision access | no decision-maker | indirect access | direct operator/founder access |
| Evidence quality | no tx/evidence discipline | partial records | willing to preserve complete evidence |
| Business purpose | unclear/circular | plausible but broad | explicit prize/grant/contribution payout |
| Repeat potential | one-off uncertain | annual/seasonal | recurring cohorts or programs |

## Discovery questions

### Obligation

1. What are you paying for — prizes, grants, bounties, contributor rewards, or something else?
2. How many recipients are in the next cohort?
3. What total amount and asset do you expect to pay?
4. When does the payout need to happen?
5. Is this one-time or recurring?

### Current process

6. How do recipients submit wallet/payment details today?
7. How do you approve who is owed what?
8. Who executes the transfer?
9. How do recipients know their status?
10. What happens when a transfer fails or recipient data is wrong?

### Evidence and reconciliation

11. What does finance/operations need after settlement?
12. Do you need per-recipient receipts, CSV export, tx signatures, or accounting metadata?
13. Are any recipients or amounts confidential?
14. Are there compliance, sanctions-screening, or geographic constraints?
15. Can route IDs and public transaction signatures be retained as evidence?

### Fit

16. Would you use a non-custodial routing layer if it reduced operational work?
17. What would make this unsafe or unacceptable for your organization?
18. What would need to be true for you to route the next cohort through it?

## MultiHopper production-onboarding questions

These need answers before implementation assumptions are treated as fact:

1. Is the Build & Route Challenge measurement window still open? Public sources conflict as of 2026-12-01: the Earn listing is open with winner announcement by January 25, 2027, while the campaign page says the measurement window ran October 21–November 30, 2026.
2. Which prize-allocation rule governs: volume-proportional top-three split or fixed 60% / 25% / 15% shares?
3. What are the production API base URL, authentication model, and onboarding steps?
4. How is a registered integration identifier issued?
5. Which assets and route types qualify for the Build & Route Challenge?
6. How are percentage fees calculated and attributed?
7. Are Multi-Send/batched recipient payouts supported?
8. What recipient/sponsor compliance information is required?
9. How are failed, refunded, discounted, or excluded transfers represented?
10. What webhook or polling interface exists for route status?
11. What evidence does the review team expect for qualifying-volume reconciliation?

## Outreach templates

### Short DM

> Hey — I’m working on PledgeBond. We help hackathon/grant organizers route cohort payouts, track recipient status, and reconcile settlement evidence without taking custody of sponsor funds.
>
> I saw you’re running <program/hackathon>. Do you have a winner/grant payout cohort coming up? I’m looking for one design partner with a real payout batch, ideally $100k+, and I’d love to learn how you handle payout ops today.

### Email

> Subject: payout routing + reconciliation for <program>
>
> Hi <name>,
>
> I’m working on PledgeBond, a payout-routing and verification rail for hackathon prizes, grants, and builder rewards.
>
> The operational problem we’re focused on: sponsors already owe a cohort money, but recipient approval, wallet collection, transfer execution, status updates, exceptions, and reconciliation are usually scattered across spreadsheets and manual wallet ops.
>
> PledgeBond is being built to give you one campaign view with recipient verification, non-custodial payout routing, per-recipient status, settlement evidence, and a reconciliation report. The long-term benefit is a verified public record showing that your program pays builders quickly and reliably.
>
> Do you have a prize/grant cohort payout coming up in the next few weeks? I’m looking for one design partner with real payout volume — ideally $100k+ — and would value 20 minutes to understand your current process and constraints.
>
> Best,
> <name>

### Follow-up

> Quick follow-up — even if you don’t need routing help, I’d still love to know how your team currently handles winner/grant payouts and where the process breaks. The key operational details are recipient count, expected volume, payout date, asset/chain, and reconciliation requirements.

## Objection handling

| Objection | Response |
|---|---|
| “We already pay manually.” | Manual works until recipient count and exceptions grow. The value is status, reconciliation, and evidence — not just sending transfers. |
| “We do not want another custodian.” | The intended flow is sponsor-held/non-custodial wherever possible; PledgeBond orchestrates and verifies rather than absorbing funds. |
| “We cannot expose recipient data.” | Recipient-facing views are sanitized; sensitive evidence can remain private while tx-level facts are preserved. |
| “We only care about the hackathon, not financial infrastructure.” | The product is post-hackathon follow-through: paying winners correctly and proving it. |
| “Is the integration production-ready?” | Be precise: the campaign slice exists, but the production routing adapter is gated on real onboarding and partner validation. |

## Do not claim

- Do not claim MultiHopper production integration exists before it does.
- Do not claim routing erases public-chain provenance or provides anonymity.
- Do not claim a settled transfer proves the underlying claim was deserved; transfer evidence and claim verification are separate.
- Do not imply PledgeBond custodies sponsor funds.
- Do not promise challenge qualification or revenue share before volume and terms are confirmed.

## Lead tracker template

Copy this table into a spreadsheet or CRM. Keep sensitive recipient/customer evidence private.

| Lead | Segment | Contact | Next payout date | Est. volume | Asset/chain | Recipients | Decision access | Evidence quality | Score | Status | Next action |
|---|---|---|---:|---:|---|---:|---|---|---:|---|---|
| example-org | hackathon organizer | name / email / telegram | 2026-12-15 | $150k | USDC/Solana | 25 | direct | high | 12 | contacted | send discovery questions |

## Status definitions

- `new` — identified but not contacted
- `contacted` — first outreach sent
- `replied` — conversation started
- `qualified` — real obligation, timing, volume, and decision access confirmed
- `design_partner` — agreed to evaluate/run a campaign
- `campaign_scoped` — recipient set, asset, amount, and date frozen
- `routed` — production route created
- `settled` — payout evidence reconciled
- `closed_lost` — no fit or no volume

## First target list sources

Use existing ecosystem assets before buying data:

- Devpost hackathons already being ingested by the app,
- Colosseum/Solana ecosystem hackathons and grant programs,
- Superteam Earn sponsors and bounty programs,
- accelerator/demo-day cohorts,
- open-source grant programs,
- agent-work/bounty sponsors paying contributors.

The initial researched lead list — with public signals, key unknowns, and a
competitive-scan warning — lives in [SPONSOR_LEADS.md](./SPONSOR_LEADS.md).
