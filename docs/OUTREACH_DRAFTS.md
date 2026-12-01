# Outreach Drafts — Ready to Send

> **Status:** drafts prepared 2026-12-01, **not yet sent**. Sending requires the
> founder's identity (name/email) and explicit approval — these messages create
> first impressions with counterparties. Fill `<placeholders>`, review, then send
> through the listed channel.
>
> Templates and qualification rubric: [SPONSOR_OUTREACH.md](./SPONSOR_OUTREACH.md).
> Lead context: [SPONSOR_LEADS.md](./SPONSOR_LEADS.md).

## 1. MultiHopper — rules clarification + builder relationship

**Channels (in order of preference):**
1. Builder chat linked from the [campaign page](https://business.multihopper.com/build-and-route/) — "Get setup and attribution help in the builder chat" (fastest, builders-oriented)
2. Contact form at [business.multihopper.com/contact](https://business.multihopper.com/contact/) — **500 character limit**, use the short version
3. Email enigma@multihopper.com (CEO) — use the long version for the detailed questions

### Short version (fits the 500-char contact form, 459 chars)

> Hi — building PledgeBond: payout routing + verification for hackathon/grant cohort payouts, integrating MultiHopper multi-destination transfers. Three questions: (1) Is the Build & Route measurement window final (Oct 21–Nov 30) or extended? The Earn listing takes submissions until Jan 11, 2027. (2) Prize split volume-proportional or fixed 60/25/15? (3) Is the 0.25% integrator share automatic with any mh_live key, or is a separate agreement needed? Thanks!

### Long version (email / builder chat)

> Subject: Build & Route clarification + cohort payout integration
>
> Hi Enigma,
>
> I'm building PledgeBond — a payout routing and verification product for
> hackathon organizers and grant programs. The product: a sponsor's obligation
> to pay a cohort becomes a tracked payout campaign; MultiHopper multi-destination
> transfers execute the settlement; recipients get per-recipient status, and the
> sponsor gets reconciliation evidence. This is close to your "creator and
> marketplace payouts" and "payroll" build archetypes.
>
> I've read the dev docs — the API shape is clear (self-serve keys, atomic 50/50
> fee split, 20 destinations per transfer, per-recipient payoutSignature/paidAt —
> which is exactly the evidence model we need). Three questions I can't answer
> from public sources:
>
> 1. **Measurement window:** the campaign page says Oct 21–Nov 30, 2026, but the
>    Earn listing still accepts submissions until January 11, 2027. Is the volume
>    measurement window final, or extended? If it's final, is there any path for
>    products that started integrating after November?
> 2. **Prize allocation:** the Earn listing describes a volume-proportional
>    top-three split; the campaign page describes fixed 60/25/15. Which governs?
> 3. **Revenue share terms:** is the 0.25% integrator share truly automatic for
>    any `mh_live` key, or do "agreed revenue-sharing terms" (listing language)
>    modify it? Any minimums or verification requirements?
>
> Two product questions while I have you:
>
> 4. For cohort payouts of 20–100 recipients, do you recommend batched
>    multi-destination transfers or one transfer per recipient? Any operational
>    guidance on SPL (USDC) multi-destination support status on mainnet?
> 5. Do you ever make introductions to teams looking for payout infrastructure?
>    Happy to share what we're seeing from the hackathon-organizer side.
>
> We're validating real sponsor demand now — a hackathon organizer with a
> six-figure winner cohort is the target first campaign. Happy to jump on a
> quick call if easier.
>
> Best,
> `<name>` — PledgeBond
> `<contact>`

## 2. Colosseum — warm path (we're in the arena)

**Channel:** Colosseum arena DM / existing relationship thread; fallback X DM to
@mattytay or email if known. Target **Aryn Savini White (Operations Lead)** for
the operational conversation; Matty Taylor for the strategic one.

### Message

> Hey `<name>` — quick question from inside the arena. I'm the builder behind
> PledgeBond (`<arena project link>`).
>
> With World's Fair winners just announced, you're probably staring down the
> payout cohort right now — several hundred thousand across track winners, plus
> accelerator payments in January. I'm building payout routing + reconciliation
> infrastructure exactly for this: recipient verification, batched non-custodial
> settlement on Solana, per-recipient status pages, and machine-readable evidence
> of who was paid what, when.
>
> Two asks:
> 1. Would love 20 minutes to understand how you handle winner payouts today —
>    even if you never use what I'm building, the workflow detail shapes the product.
> 2. If the ops are genuinely painful, I'd like PledgeBond to run one real cohort
>    payout for you as a design partner — free pilot, you keep full custody, and
>    you get the reconciliation report either way.
>
> Worth a chat this week? The timing is selfishly good for me — winners are
> waiting right now, which is exactly the moment this product exists for.

**Note:** before sending, verify on the arena whether World's Fair winners have
actually been announced and whether PledgeBond's own submission placed — if we
won anything, the opening line becomes "as a winner currently waiting for my own
prize payout" which is the strongest possible version of this pitch.

## 3. Encode Club — cold but high-fit

**Channel:** info@encode.club; consider also the partnerships form/path on
encodeclub.com/partners. Target Katerina Cabolis (Head of Bizops) or whoever owns
program operations.

### Email

> Subject: winner payout operations for Solana/Arc programs
>
> Hi `<name>`,
>
> Encode runs more builder programs than almost anyone — and the Solana Hackathon
> 2026 cohort finished on November 19, which means winner payouts are presumably
> in motion right now.
>
> I'm building PledgeBond: payout routing and verification infrastructure for
> hackathon and grant operators. One campaign view — recipient verification,
> non-custodial batched settlement, per-recipient status, settlement evidence,
> and a reconciliation report your finance ops can actually close a program with.
> The byproduct is a public record that Encode programs pay winners fast — which
> is genuinely good marketing with builders.
>
> I'm looking for one design partner with a real cohort payout. Before pitching
> harder, I'd honestly just like to learn: who operationally pays your winners
> today — Encode, or the sponsoring foundation? And how long does it typically
> take from winner announcement to money in the winner's wallet?
>
> 20 minutes this week or next? Happy to work around London hours.
>
> Best,
> `<name>` — PledgeBond

## 4. ETHGlobal — channel first, partners second

**Channel:** hello@ethglobal.com — goal is intel + referrals, not a direct sale
(ETHGlobal partners pay their own winners).

### Email

> Subject: how do your prize partners pay winners?
>
> Hi ETHGlobal team,
>
> I'm building payout routing + verification infrastructure for hackathon prize
> payouts (PledgeBond). Your model is interesting for us: partner prizes are
> evaluated and paid by each partner independently — which means after every
> event, dozens of ecosystem teams each run their own winner payout process.
>
> Two questions:
> 1. Do partners ever ask you for help operationalizing prize payments — wallet
>    collection, timing, compliance — or is it fully hands-off?
> 2. If I wanted to offer batched payout routing + reconciliation to your
>    recurring prize partners (free pilot for the first), is there a referral
>    path or partner channel you'd point me to?
>
> Context: recipients waiting 60–90 days for confirmed prizes is the norm across
> the ecosystem. We route the payout and produce verifiable settlement evidence,
> so sponsors also get public proof they pay fast.
>
> Thanks — even a one-line pointer helps.
> `<name>` — PledgeBond

## 5. Circle / Arc ecosystem — dual track

**Channel A — customer angle:** ecosystem contact via Arc community events
(Corey Cooper / Anthony Kelani / Blessing Adesiji are public DevRel faces).
**Channel B — funding angle:** Circle Grants portal application — this is a
separate artifact, not a message, and should be prepared carefully since
PledgeBond is genuinely well-aligned (Arc-native, USDC, agentic payments).

### Ecosystem message

> Hi `<name>` — I'm building PledgeBond on Arc: payout verification and routing
> infrastructure for builder/grant payouts, USDC-native. The insight driving it:
> milestone-based grants and hackathon prizes are scheduled multi-recipient
> payouts, but every program runs them manually and nobody can prove afterward
> who paid how fast.
>
> Two things:
> 1. I'd love to understand how Circle's own ecosystem programs (grants,
>    hackathon prizes — e.g., the Encode-run Arc hackathons) handle disbursement
>    operations today, and where it hurts.
> 2. PledgeBond itself seems strongly aligned with the relaunched Circle
>    Developer Grants priorities — Arc core to settlement, USDC, agentic payments.
>    Anything I should know before applying beyond what's on the portal?
>
> Happy to share a demo of the testnet rail. 20 minutes?
>
> `<name>` — PledgeBond

## 6. Superteam Earn sponsor operators — templated

**Channel:** sponsor contact paths visible on their Earn profiles / team X
accounts. Use per-sponsor customization; the highest-volume active sponsors
should be identified from the Earn leaderboard first (that enrichment step is
still open — see below).

> Hey `<name>` — noticed `<team>` runs recurring bounties on Superteam Earn.
> Quick question: after you pick winners, how do payouts actually happen on your
> side — manual wallet transfers from a treasury multisig? How long do winners
> typically wait?
>
> I ask because I'm building PledgeBond: batched payout routing for bounty/grant
> sponsors — one flow to pay a whole winner cohort, per-recipient status,
> compliance screening on every transfer, and a public record that `<team>` pays
> fast. Non-custodial, USDC/SOL on Solana.
>
> If payout ops are even mildly annoying for your team, I'd love 15 minutes —
> and I'm looking for one design partner to run a real cohort payout as a free
> pilot.

## What is still needed before these go out

| Gap | Why it matters |
|---|---|
| sender identity: name, email, project links | every message has placeholders |
| PledgeBond arena/Colosseum status | determines whether the Colosseum pitch is warm or cold |
| one visible artifact to link | a live demo URL or 2-min video of the payout campaign flow; cold outreach without anything to look at converts poorly |
| Superteam Earn sponsor leaderboard pass | pick the 3–5 highest-volume active sponsors before using template 6 |
| owner's approval on each final text | these are first impressions with real counterparties |

## Sending order recommendation

1. **MultiHopper builder chat** — low stakes, high information value; do first, today.
2. **Colosseum** — timing-sensitive (payout window open now); warmest relationship.
3. **Encode** — timing-sensitive (Solana Hackathon payouts in flight).
4. **Circle/Arc + ETHGlobal** — slower cycles; send this week but expect longer.
5. **Superteam sponsors** — after the leaderboard enrichment pass.
