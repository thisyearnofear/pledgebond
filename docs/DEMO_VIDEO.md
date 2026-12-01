# Demo Video — "The Machine That Pays" (~2:45)

> **Status:** historical or opportunity-specific submission material. It may describe
> prior product models, expired hackathon positioning, or supporting experiments. It is
> not current product truth. Use [VISION.md](./VISION.md) for product direction and
> [NEXT_STEPS.md](./NEXT_STEPS.md) for active execution priorities.

Hackathon demo video for Encode Club Solana Hackathon 2026 + MLH Solana
Hackathon. Narrative: the agent economy is forming; PledgeBond's agents get
paid per call on Solana — per-call, delegated, and protocol-agnostic.

## Assets already captured

- `docs/video/pledgebond-demo.cast` — asciinema capture of the real
  `402 → PAYMENT-REQUIRED → PAYMENT-SIGNATURE → settlement → 200` flow
  (x402 scout call, tx `2ukRFpG2DQNCjC3K…`). Convert with `agg` or re-record
  in a visible terminal for crisp footage.
- Verified devnet txs for b-roll / end card:
  - x402 settlement: `5JANdnu5pkU9eaAiVLjHdAjM8CKuLGgw2f3VJkmf74fu3PCrLQwRoAESdqc13KfEidhobLq7tBEN5jRF4bv3E6YC`
  - spend-session deposits: `4aytCry4…`, `4TE3JK7N…`
  - MPP: live challenge at `GET /api/mpp-demo` (402 + `WWW-Authenticate: Payment`)
- Page: `http://localhost:3000/agents` (nav: "Agent API").

## Shot list

### Cold open — scale (0:00–0:25)
- Black → kinetic type ticker: hackathons/month, prize pools, "payment system built in 1997"
- Dashboard mock: "Payout pending · Day 47" → timelapse calendar flips
- VO/text: *"You won. Now wait 90 days. Meanwhile, an AI agent just hit a paywall — and had a wallet."*

### Act 1 — the agent pays (0:25–0:55)
- Terminal (use `pledgebond-demo.cast` or re-record): `402 Payment Required` →
  `PAYMENT-REQUIRED` decode → wallet approve → settle → `200`
- Hard cut: Solana Explorer, tx confirmed `err: null`
- Type: **"paid → verified → served. in under a second."**

### Act 2 — the allowance (0:55–1:50) — money shot
- Screen-record `/agents`: faucet → "Fund $0.50 session" → session card
  (`+5% loyalty bonus` visible) → rapid Scout/Verify calls, **zero signatures**
- Ledger drains live; notification bell pings "🤖 Agent paid on Solana"
- Hit **revoke** → next call fails closed 402
- Type: **"one deposit. a capped budget. no signatures. no surprises."**
  then **"agents with allowances — not unlimited keys."**

### Act 3 — protocol flex (1:50–2:10)
- Triptych ~5s each: x402 per-call → MPP payment page (`/api/mpp-demo`) →
  back to rail picker
- Type: **"x402. MPP. sessions. one API — we didn't pick a winner."**

### Act 4 — landing (2:10–2:45)
- Pull back to leaderboard / verified wins; agents that verify wins now get paid
- Type: **"Hackathons created the fastest-growing prize economy in software.
  The winners waited. The agents didn't have to."**
- End card: repo · `/agents` · tx links · both hackathons

## Production notes

- Sound design: chime on each settlement; silence before the bell ping
- Keep Explorer links visible during settlements — judges will click
- 1080p+, one clean take of the live flow (~90s) is the spine
- Render path: Editframe composition (see editframe-composition skill) or
  any editor; the `.cast` converts via `agg` (cargo install agg) or re-record

## Render-ready composition

`video/` contains an Editframe composition implementing this shot list —
seven sequenced scenes, 1920×1080, CSS-keyframe motion (deterministic under
Editframe's render clock). See `video/README.md` for preview + render steps.
