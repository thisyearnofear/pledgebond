# PledgeBond demo video — "The Machine That Pays"

Editframe composition for the hackathon demo video (~112s, 1920×1080).
Shot list and copy: `../docs/DEMO_VIDEO.md`.

## Run preview

```bash
cd video
pnpm install --ignore-workspace   # standalone install (outside pnpm workspace)
pnpm dev -- --port 5199           # open http://localhost:5199
```

The composition is declarative in `index.html` — seven `ef-timegroup` scenes
in sequence mode with 0.6s overlaps. All motion is CSS keyframes, which
Editframe seeks to each scene's clock (deterministic under render).

## Render to MP4

Requires the Editframe runtime bridge (https://editframe.com/agent):

1. Install the bridge / component root, then set `EDITFRAME_BRIDGE_PATH` or
   `EDITFRAME_COMPONENT_ROOT`.
2. Open the composition in the browser editor (`/@ef/workspace` with the
   `@editframe/vite-plugin`, or the standalone elements preview) and export,
   or call `renderTimegroupToVideo(timegroup)` from `@editframe/elements` in
   a Playwright-driven page — it uses WebCodecs + `seekForRender`.

## Swapping in real footage

- Terminal capture: `docs/video/pledgebond-demo.cast` (asciinema). Convert
  with `agg` (`cargo install agg`) or re-record visibly, then drop an
  `<ef-video src="...">` into scene 3/4.
- Browser capture of `/agents`: replace the HTML mock in scene 5 with an
  `<ef-video>` of the real screen recording for the money shot.

## Scene map

| # | Duration | Content |
|---|----------|---------|
| 1 | 8s | scale cold open — hackathon economy ticker |
| 2 | 8s | "You won. Now wait 90 days." |
| 3 | 10s | agent hits `402 Payment Required` |
| 4 | 16s | x402 paid → verified → served + tx card |
| 5 | 30s | `/agents` rail picker + spend-session ledger |
| 6 | 14s | x402 / MPP / sessions triptych |
| 7 | 26s | thesis + end card with real tx hashes |
