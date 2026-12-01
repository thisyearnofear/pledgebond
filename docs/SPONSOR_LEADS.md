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

## Tier 1 — highest-priority leads

| Lead | Segment | Why it fits | Known public signal | Key unknown | Next action |
|---|---|---|---|---|---|
| Colosseum | hackathon organizer/accelerator | Large cohorts, meaningful prize pools, winner announcements weeks after submissions, accelerator funding follows | Hackathons run twice yearly; winners earn non-dilutive prizes; World’s Fair listed $840k prizes + accelerator funding. [Site](https://colosseum.com/hackathon) / [World’s Fair](https://colosseum.com/worldsfair) | who operationally pays winners, timing, chain/asset, whether they need help | highest-priority design-partner outreach |
| Superteam Earn sponsors | bounty/project sponsor marketplace | Many sponsors already pay external contributors; payouts happen in USDC/SOL and winner payment processes vary by sponsor | Earn docs describe sponsor payouts and winner payment forms/wallets. [FAQ](https://docs.superteam.fun/the-superteam-handbook/community/faqs/superteam-earn-faq) / [Sponsor page](https://superteam.fun/earn/sponsor/) | whether Earn itself or individual sponsors own payout pain | map active high-value sponsors; contact sponsor operators, not just Superteam |
| ETHGlobal ecosystem sponsors | hackathon organizer + sponsor network | Recurring events with many ecosystem-sponsored prize tracks; sponsor payouts may be fragmented | ETHGlobal events list prize pools around $175k and sponsors such as ENS, World, Arc, Hedera, Uniswap Foundation. [Example](https://ethglobal.com/events/mumbai) | which sponsors self-manage payout vs ETHGlobal | contact sponsor ecosystem teams directly after recent events |
| Encode Club | hackathon/bootcamp/accelerator operator | Runs Solana hackathons/bootcamps/accelerators; recent Solana hackathon ended in November and accelerator cohort starts December | [Programs](https://www.encodeclub.com/programmes) show active and past Solana programs | cash prize vs non-cash accelerator mix; whether payout operations are painful | ask about post-hackathon winner operations and sponsor payouts |
| Solana Foundation / Solana hackathon infrastructure | ecosystem sponsor + hackathon platform | Directly aligned with Solana payout routing; already thinks in terms of sponsor-funded bounties and winner payment | [hackathons.solana.com](https://hackathons.solana.com/how-it-works) says sponsors fund bounties and winners get paid | how much is already solved by their escrow flow | treat as partner/competitive intelligence conversation, not a naive sales pitch |
| MultiHopper builder community | channel/partner | MultiHopper may know payout/routing use cases looking for products | Build & Route materials explicitly suggest payroll, creator payouts, launch distribution, treasury workflows | whether introductions are allowed/useful | ask onboarding contact for customer archetypes and referral path |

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
