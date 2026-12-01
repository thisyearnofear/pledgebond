# Glossary

Controlled vocabulary for the current product. If a term is not here, prefer the
closest existing term rather than inventing a parallel concept. Historical terms
are listed at the end so they do not quietly re-enter current docs or code.

---

## Product roles

| Term | Definition |
|---|---|
| **Builder** | Person or team that won a hackathon prize, grant, bounty, or similar award and may later borrow against a confirmed unpaid win. |
| **Bridge Lender** | Capital provider who funds bridge loans. Bears credit risk and loses money when a borrower defaults. |
| **Bettor** | Participant who stakes USDC on whether a declared win will actually be paid. Downside is bounded at stake. Bettor capital never funds loans and never absorbs borrower defaults. |
| **Sponsor** | Organization or funded party that owes/routes a cohort payout — for example a hackathon organizer, grant program, accelerator, OSS funding program, or bounty sponsor. |
| **Organizer** | The entity operating a hackathon or program. Often the sponsor, but not always; a sponsor may fund payouts through an organizer. |
| **Recipient** | Person or team due to receive money in a payout campaign. A recipient may also be a builder, but the terms are not interchangeable in routing docs. |
| **Verifier** | Person or system attesting that a payout occurred. Verification authority must be independent enough that builders cannot vouch for themselves. |

## Product concepts

| Term | Definition |
|---|---|
| **Bridge Loan** | USDC advanced to a builder against a confirmed, declared win. Repaid when the organizer/sponsor pays the underlying prize. The core credit instrument. |
| **Confirmed Win** | A hackathon/program win declared by an appropriate host or verifier and bound to the rail, producing a dated public record that makes the unpaid prize legible. |
| **Declared Win** | An on-chain assertion that a builder won a given hackathon/program and is owed a prize. The claim a bridge loan may be written against. |
| **Collateral** | Assets a builder locks to secure a bridge loan. Released on repayment, liquidated on default. |
| **Overcollateralization** | Securing a loan with collateral worth more than principal. Default means liquidation rather than an unallocated platform loss. |
| **First-Loss Tranche** | Designated capital that absorbs loan defaults up to its size, protecting lenders above it. This is what allows the platform itself to avoid absorbing credit losses. |
| **Default** | A bridge loan not repaid by its due date. Resolved by collateral liquidation or first-loss absorption. |
| **Repayment** | The builder returning bridge-loan principal at par, typically when the organizer/sponsor pays the prize. |
| **Settlement** | Closing a loan or market: repaying lenders, releasing collateral, resolving market positions, and updating payment history. |
| **Credibility** | Public payment record: coverage, speed, and defaults. Derived from settled outcomes, never assigned by an admin. |
| **Coverage Rate** | Share of resolved wins that were actually paid. The lending analogue is repayment rate. Both are derived metrics. |
| **Time-to-Pay** | Time between a win being declared and payment actually landing. The North Star is time-to-cash for confirmed winners. |

## Payout routing terms

| Term | Definition |
|---|---|
| **Payout Campaign** | A sponsor's verified obligation to pay a cohort of recipients. Recorded in `payoutCampaigns` with recipient state, approval state, route state, and settlement evidence. |
| **Payout Router** | Sponsor-facing rail that verifies obligations, records payout instructions, creates routes through an adapter, reconciles settlement, and exposes recipient status. The router tracks payment flow; it should not custody sponsor funds. |
| **Claim Verification** | Verification that the underlying win/obligation is real and correctly attributed. Answers “is this payment actually owed?” |
| **Transfer Verification** | Verification that money moved to the intended recipient. Answers “did payment settle?” |
| **Routing** | Execution of an approved payout through a transfer adapter such as MultiHopper. Routing is not claim verification. |
| **Settlement Evidence** | Machine-checkable artifacts proving payment status: route IDs, transaction signatures, timestamps, amounts, recipients, exceptions, and reconciliation metadata. |
| **Volume Ledger** | Machine-readable record of routed principal, collected fees, route IDs, signatures, recipient counts, timestamps, exclusions, and business purpose. Required for payout-routing evidence. |
| **Exception** | A payout or route state requiring intervention — failed transfer, blocked recipient, bad wallet data, partial settlement, refund, or reconciliation mismatch. |
| **Reconciliation Report** | Sponsor-facing summary of who was approved, routed, paid, partially paid, failed, excluded, or remains open. |

## Revenue terms

| Term | Definition |
|---|---|
| **Notional Fee** | Fee charged in basis points of transaction value. Loan origination is implemented in the current contract; routing revenue share is a separate integration-level revenue path. Never a share of winnings. |
| **Origination Fee** | Fee charged when a bridge loan is accepted and principal is drawn. |
| **Market Fee** | Potential future fee on market settlement/stake. Not currently implemented as a core contract fee. |
| **Routing Revenue Share** | Integration-level share of qualifying routed transfer volume. For MultiHopper, documented as 0.25% of qualifying full-fee volume subject to partner terms. |

## Infrastructure terms

| Term | Definition |
|---|---|
| **HackathonRegistry** | Contract/source of truth for hackathons and winner declarations. `declareWinner` / `recordPayout` anchor the `declaredAt` / `paidAt` pair. |
| **LiquidityRail** | Core EVM contract holding loan principal, collateral, bet stakes, tranches, and accrued fees as separately accounted reserves. |
| **MultiHopperService** | Server-side adapter boundary for MultiHopper. All MultiHopper access goes through this service; production must fail closed without real onboarding/credentials. |
| **PayoutVerifierService** | Service that verifies payment settlement across supported providers/chains, including Circle, EVM receipts, and Solana transfer scans. |
| **Entity Secret** | Circle API credential used to sign W3S SDK requests. Server-side only. |
| **Idempotency Key** | Unique token submitted with payment/API requests to prevent duplicate transactions on retry. |
| **W3S** | Circle Developer-Controlled Wallets SDK used for server-side wallet operations. |
| **x402** | Payment-required protocol used for per-call AI/agent billing. Exact implementation details vary by chain/opportunity. |
| **Nanopayment** | Very small USDC payment for an AI/agent call. Supporting revenue, not the core business model. |
| **SNS** | Solana Name Service — `.sol` identities for human-readable wallet/agent names. Supporting infrastructure. |
| **QVAC** | Local-first AI inference SDK. Supporting infrastructure, not core product logic. |
| **Torque** | External analytics/incentive integration. Supporting surface only. |

## AI terminology boundary

The product may expose an AI analysis agent historically named **Underwriter**.
That name does **not** mean the platform underwrites credit. If the agent is
renamed, prefer a term such as **Analyst** or **Risk Analyst** to reduce confusion.
Until then, every doc should make the distinction explicit: software can analyze
risk; the platform cannot absorb it.

## Deleted or restricted terms

These described the previous credit-line model and must not reappear in current
product positioning except as historical references.

| Term | Why it is restricted or deleted |
|---|---|
| **Backer** | Too ambiguous: pooled credit-risk capital and speculative capital into one role. Use **Bridge Lender** or **Bettor**. Legacy UI copy may still need migration. |
| **Backing** | Legacy stake/multiplier language. Use lending, betting, or routing depending on the actual mechanism. |
| **Builder Credit Score** | Admin-assigned 0–850 score. Replaced by derived credibility. |
| **Credit Line** | Replaced by bridge loans tied to specific confirmed wins. |
| **Multiplier** | Any leverage above the underlying prize is a promise backed by someone other than the prize. Removed entirely. |
| **Prize escrow / prize pool backing** | Implied platform custody or platform-funded outcomes inconsistent with the current invariants. |
| **Platform underwriting** | Explicitly forbidden. The platform never absorbs credit loss. |
| **Rail** as a three-rail capital stack | Replaced by the current bridge-loan + payout-market + payout-router vocabulary. |
| **Milestone-backed credit** | Belongs to the retired model. Payout routing and winner verification should not silently reuse it as a credit primitive. |
