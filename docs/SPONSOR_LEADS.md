# Sponsor Leads — Initial Validation List

> **Status:** unqualified hypotheses, not commitments. Volume, dates, and payout
> pain must be verified through outreach. Use the qualification rubric in
> [SPONSOR_OUTREACH.md](./SPONSOR_OUTREACH.md) before treating any lead as real.
>
> Last updated: 2026-12-01.

## Market validation warning

The payout-routing pain is real enough that other products are already attacking it:

- **DoraHacks + Merit Systems** launched prize distribution inside the DoraHacks organizer dashboard, with prize funds deposited by bank transfer or USDC on Base and payouts handled by Merit Systems. This is direct evidence of demand — and direct competition. Source: [DoraHacks prize distribution announcement](https://dorahacks.io/blog/news/prize-distribution).
- **hackathons.solana.com** describes a flow where sponsors fund bounty tracks in onchain escrow and sponsor bounty rewards are sent to winning wallets. Source: [How it works](https://hackathons.solana.com/how-itworks).

Implication: PledgeBond should not pitch “we can pay winners” as a generic capability. The sharper wedge is:

1. verified recipient/claim state before money moves,
2. sponsor- or chain-agnostic reconciliation,
3. recipient status transparency,
4. public `paidAt` credibility records,
5. downstream bridge liquidity against verified unpaid prizes.

## Tier 1 — highest-priority leads (enriched 2026-12-01)

### 1. Colosseum — top priority, payout window open NOW

- **Why:** World's Fair hackathon ($840k prizes + $2.5M seed funding) submissions
  closed Oct 12, 2026; per Colosseum's annual calendar, winners are chosen end of
  November — **winners are entering the payout window right now**. Accelerator
  ($250k/team) payments follow Jan–Mar. Next hackathon ("Frontier") Apr–May 2027.
- **Contacts:** cofounders Matty Taylor (started Solana's hackathon program in
  2020 — he knows this pain personally), Clay Robbins, Nate Levine; **Aryn
  Savini White, Operations Lead** — likely the person who operationally pays
  winners. Team is ~7 people. [colosseum.com/about](https://colosseum.com/about)
- **Warm path:** PledgeBond itself is a Colosseum participant — use the existing
  relationship/arena profile, not cold outreach.
- **Key unknowns:** who pays winners (Colosseum vs track sponsors), chain/asset,
  current process, whether winner payment timing is a pain they feel or just
  one winners feel.

### 2. Superteam Earn sponsors — closest to real bounty payout pain

- **Payment mechanics confirmed:** Superteam/Solana-sponsored listings → a lead
  sends winners a payment form, KYC required, payment within 7 days of the form.
  **External sponsors** pay the winner's Earn-linked wallet directly, on whatever
  timeline each sponsor sets; some demand invoices/KYC. The [Terms of Use](https://superteam.fun/earn/terms-of-use.pdf)
  explicitly disclaim all payment liability — Earn is a platform, not a payer.
- **Structural insight:** sponsors can optionally escrow funds on-chain for
  proof-of-funds, or settle entirely off-platform. Payment is fragmented,
  manual, and unverified — exactly the thesis. But Earn charges **zero
  commission**, so a 0.5% routing fee must be justified purely on operations.
- **The customer is the sponsor teams** (Jupiter-scale ecosystem teams paying
  $300k+ through the platform), not Earn itself — though Earn is a channel and
  potential partner.
- **Key unknowns:** which active sponsors have the largest recurring payout
  volume; whether winner complaints about payment speed exist publicly.

### 3. Encode Club — unique: runs BOTH Solana and Arc programs

- **Why critical:** Encode is the lead partner for Solana bootcamps/hackathons/
  accelerators **and** for Arc programs (Arc DeFi Hackathon, Arc 101 Bootcamp,
  Programmable Money Accelerator). PledgeBond's contracts live on Arc — Encode
  is the one operator straddling both chains in our story.
- **Timing:** Solana Hackathon 2026 ended Nov 19, 2026 — winners in the payout
  window NOW. Encode x Solana Accelerator Winter Cohort starts Dec 7, 2026.
- **Contacts:** info@encode.club; Katerina Cabolis (Head of Bizops) per LinkedIn;
  partnerships page explicitly invites sponsor/hackathon conversations. London
  HQ, ~28 employees.
- **Key unknowns:** cash-prize vs accelerator-equity mix; whether Encode pays
  winners or the sponsor (Solana Foundation/Circle) does.

### 4. ETHGlobal partner ecosystem — fragmented sponsor payouts at scale

- **Model confirmed:** hackers select up to 3 partner prizes; **each partner
  evaluates and pays its own winners** — payout responsibility is fragmented
  across dozens of ecosystem partners per event. ETHGlobal itself is a channel;
  the partners are the customers.
- **Events:** Agentic Markets async hackathon Dec 3–10, 2026 (live this week);
  Cannes Apr 2027; New York Jun 2027; Tokyo Aug 2027; Lisbon Oct 2027. Prize
  pools ~$175k/event across partners.
- **Contacts:** hello@ethglobal.com + event Discords.
- **Key unknowns:** which recurring partners (ENS, World, Arc, Hedera, Uniswap
  Foundation) self-manage prize payouts vs pay through any central process.

### 5. Circle / Arc ecosystem — strategic alignment, grants need payout rails

- **Why:** [Circle Developer Grants](https://www.circle.com/grant) relaunched
  May 2026 — **milestone-based USDC funding** for Arc builders, with "agentic
  economic activity" as a stated priority. Milestone-based grants ARE scheduled
  multi-recipient payouts — the exact product shape. PledgeBond is already
  Arc-native.
- **Contacts:** Corey Cooper (Sr Manager, DevRel + Ecosystem Marketing), Anthony
  Kelani (Director, Ecosystem Growth), Blessing Adesiji (DevRel EMEA) — all
  public via Arc community events. Application path: Circle Grants portal.
- **Dual angle:** (a) customer — Circle/ecosystem programs routing grant and
  hackathon payouts; (b) beneficiary — PledgeBond itself is a credible grants
  applicant, which funds the work.
- **Key unknowns:** whether grant disbursement is centralized inside Circle or
  painful enough to outsource; mainnet timing for Arc.

### 6. Solana Foundation / hackathons.solana.com — partner or competitive intel

- Already uses onchain escrow for sponsor bounties — treat as a
  partner/intelligence conversation, not a naive sales pitch.

### 7. MultiHopper itself — channel, not just infrastructure

- MultiHopper's build ideas literally list payroll, creator/marketplace payouts,
  and launch distribution as target use cases; the team (enigma@multihopper.com,
  builder chat, X @multihopper) can confirm which archetypes already ask them
  for cohort payouts — a referral path.

## Tier 2 — fresh or recurring hackathon organizers

| Lead | Segment | Why it fits | Known public signal | Key unknown | Next action |
|---|---|---|---|---|---|
| University Blockchain Conference Hackathon | university hackathon | Recent crypto hackathon with cash prizes and sponsor tracks | Devpost lists $22k cash, Nov 13–20 2026, sponsors including Solana/Circle ecosystem participants. [Page](https://ubc-hackathon-2026.devpost.com/) | winners may already be in payout window; who pays | immediate outreach; ask process rather than assuming need |
| Midwest Blockchain Conference | university/regional hackathon | Annual crypto hackathon with Solana/Base tracks and meaningful prize pool | 2025 event listed $40k cash. [Page](https://mbc.devpost.com/) | next event timing, organizer contact | qualify for next cohort |
| Blockchain@Berkeley / B@BHacks | university blockchain org | Annual sponsor-backed crypto hackathon | 2026 event listed $20k+ cash prizes. [Page](https://babhacks-2026.devpost.com/) | next cycle timing and who pays sponsor tracks | organizer outreach |
| Superteam local chapters | regional hackathon/bounty operators | Frequent small-to-medium Solana prize pools and winner payments | Example Krakow event funded by Superteam. [Example](https://blockchain-hack-krakow.devpost.com/) | fragmented chapters, small individual volume | use as referral/network validation, not first $100k customer |
| Devpost crypto hackathon organizers | organizer channel | Many crypto events already use Devpost but payout is off-platform | UBC/MBC/B@B examples above | no central access; each organizer separate | build a scraping/lead-enrichment pass from Devpost crypto events |

## Tier 3 — grant and ecosystem funding programs

| Lead | Segment | Why it fits | Known public signal | Key unknown | Next action |
|---|---|---|---|---|---|
| Arbitrum Foundation / DAO grants | ecosystem grant program | Milestone-based funding, security subsidies, growth programs; recurring payment operations | [Arbitrum grants](https://arbitrum.foundation/grants) lists active programs and milestone-based funding | whether grants are crypto-native and how recipients are paid | research program operator, then outreach |
| Solana Foundation grants | ecosystem grant program | Strategic alignment and recurring builder funding | Public guides describe rolling grant applications | grant sizes/payment rails are not transparent | outreach through ecosystem contacts |
| Circle / Arc ecosystem programs | chain/ecosystem sponsor | Direct alignment with Arc, USDC, and PledgeBond contracts; also a sponsor of hackathons | Arc appears as an ETHGlobal sponsor; Circle has developer/grant ecosystem activity | exact program owner and budget | high-priority warm-path research |
| Uniswap Foundation | ecosystem grant program | recurring grants and hackathon sponsorship | appears as ETHGlobal sponsor; public grant program exists | current open calls and payment process | qualify before outreach |
| Aptos Foundation ecosystem grants | ecosystem grant program | grants often milestone-based, multiple recipients | public grant guides list $5k–$50k range | payment asset/process, current round status | secondary outreach |
| Stellar Development Foundation | ecosystem grant program | large marketing/ecosystem grants and recurring programs | public guides mention SDF marketing grants up to large amounts | payout process and fit with crypto routing | secondary outreach |
| Octant / Golem public-goods funding | quadratic/public goods funding | periodic cohort distributions to many projects | Octant research describes repeated epochs and matching payouts | current round mechanics and payout custody | research fit; potentially strong reconciliation use case |
| Gitcoin / quadratic funding rounds | public goods funding | historically large cohort payouts to many recipients | brand/model is directly about funding rounds | current program status must be re-verified before outreach | validate current activity first |

## Tier 4 — adjacent payer archetypes

These are not named accounts yet, but the use case may be strong if a named lead emerges through the network.

| Archetype | Why it fits | What would qualify them |
|---|---|---|
| Agent-work/bounty sponsors | Pay contributors for verified tasks; many small payouts and evidence requirements | recurring monthly volume, many recipients, documented business purpose |
| Creator/royalty marketplaces | Need multi-recipient distributions and recipient-level records | real marketplace volume, not treasury shuffling |
| Accelerator programs | Cohort reimbursements, grants, or prize follow-through | dated cohort distribution and repeated cycles |
| OSS funding programs | Maintainer/contributor payouts with evidence requirements | recurring distributions and transparent public benefit |
| Token launch/migration teams | allocation distribution and reconciliation | legitimate user distributions, not circular volume |

## Suggested first outreach order

1. **Colosseum** — best combination of cohort size, repeated hackathons, public payout delay, and strategic fit.
2. **Superteam Earn sponsor operators** — closest to real bounty payout pain; also the same ecosystem as MultiHopper.
3. **ETHGlobal sponsor ecosystem teams** — many sponsor prize tracks and fragmented payout responsibility.
4. **Encode Club** — strong Solana relationship and active program calendar.
5. **Circle/Arc ecosystem contacts** — strategic alignment with Arc/USDC and existing PledgeBond infrastructure.
6. **University crypto hackathon organizers** — smaller checks, but fresh winners and fast feedback loops.

## Disqualify quickly

Do not spend cycles on leads that:

- only want synthetic volume for a challenge,
- cannot document a genuine business obligation,
- insist on privacy/anonymity claims MultiHopper does not make,
- want PledgeBond to custody funds quietly,
- cannot identify a payout date or recipient count,
- are below meaningful volume and have no repeat potential,
- already have a solved payout flow and no interest in public payout evidence — unless they can become a data/partner channel.

## Immediate enrichment needed

Before outreach, fill in these fields for each Tier 1 lead:

| Field | Why |
|---|---|
| operator/decision-maker name | avoids generic info@ dead ends |
| next payout date | determines urgency |
| expected volume | determines challenge/customer fit |
| recipient count | measures operational pain |
| current payout method | identifies the wedge |
| chain/asset | determines MultiHopper fit |
| existing payout vendor | identifies displacement/partner strategy |
| public winner/payout complaints | strongest evidence of pain |
