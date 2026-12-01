# PledgeBond — Setup Guide

Setup notes for local development, testnet usage, and operational configuration.
For current execution priorities, read [NEXT_STEPS.md](./NEXT_STEPS.md).

## Quick start

```bash
pnpm install
pnpm dev
```

The frontend runs at `http://localhost:3000`.

Useful checks:

```bash
pnpm blockchain:test
pnpm --filter ./frontend test:run
npx tsc -p frontend --noEmit
```

## Product surfaces to know

- `/payouts` — sponsor payout-campaign flow. This is the active strategic focus.
- `/build` — builder dashboard and bridge-loan positions.
- `/back` — capital-provider workspace.
- `/leaderboard` — public credibility and payout-speed surface.
- `/explore` — project discovery.

The exact UX is still ahead of the strategy in some places: the product is a
liquidity/payout rail, not a general-purpose backing platform.

## Firebase setup

The app uses Firebase for Auth, Firestore, and Cloud Storage. Vercel handles the
frontend and API routes, but Firebase remains the backend data layer.

### Project naming

Firebase project IDs cannot be renamed — only the display name can change. The
codebase expects a project ID of `pledgebond` in `.firebaserc`,
`frontend/src/config/publicConfig.js`, and `.env.example`. If `pledgebond` is
unavailable, pick another ID and update those files consistently.

### Recommended plan

Use the **Blaze** pay-as-you-go plan rather than Spark:

- Cloud Storage for Firebase requires Blaze as of September 2024.
- Blaze still includes no-cost usage quotas; early-stage usage may remain at or near $0.
- Blaze avoids the Spark Auth/Storage restrictions that affect this app.

### Create the project

1. Create a Firebase project named `PledgeBond` with project ID `pledgebond`.
2. Enable **Authentication**, **Firestore Database**, and **Storage**.
3. Copy `.env.example` to the appropriate local env file and fill in Firebase values.
4. Deploy rules and indexes:

   ```bash
   firebase deploy --only firestore:rules --project=pledgebond
   firebase deploy --only firestore:indexes --project=pledgebond
   ```

5. If using the GCP/Vercel secret pipeline, run `./scripts/sync-secrets.sh`.

## Payment-wallet setup for testnet agents

AI-agent calls are supporting infrastructure, not the core product. They may
require USDC on Arc depending on the route and environment.

### Get Arc testnet USDC

Use the faucet or testnet guidance available in the app. Do not use production
keys or real funds for testnet development.

### Configure a payment wallet

1. Open the capital-provider workspace and locate the Economy/Agent payment controls.
2. Set up the payment wallet.
3. Deposit testnet USDC.
4. Confirm the balance appears before running paid agent calls.

### Demo/test mode

For local testing without real payment verification, demo mode must be explicitly
enabled on the server. It should never be enabled in production.

## AI agents

Agent pricing is defined in `frontend/src/lib/wallet/constants.ts`:

| Agent/type | Current configured price |
|---|---:|
| Scout | 0.01 USDC |
| Underwrite/analysis | 0.05 USDC |
| Verify | 0.001 USDC |
| Rebalance | 0.01 USDC |
| Chat | 0.005 USDC |

The agent historically called **Underwriter** is an analysis service only. It
does not mean the platform underwrites loans or absorbs losses.

Each agent response should expose:

- `status` — `ok`, `fallback`, or `error`
- `resultSource` — `live_ai`, `cached`, `rule_based`, `fallback`, or test mode
- `nextAction` — suggested next step
- `agentInfo.paymentStatus` — `verified`, `test_mode`, `degraded`, or `unverified`

## Environment variables

Use `.env.example` as the starting point. Important server-side variables include:

- Firebase client config (`NEXT_PUBLIC_FIREBASE_*`)
- Circle configuration and keys
- AI provider keys
- Solana RPC configuration
- MultiHopper server configuration when real onboarding exists

Never expose MultiHopper secrets or other server credentials through `NEXT_PUBLIC_` variables.

## Troubleshooting

### Payment Required

- Confirm the payment wallet has testnet USDC.
- Confirm the app is using the intended network/environment.
- Use demo mode only when explicitly configured for local development.

### Firebase permission errors

- Confirm the correct project ID is being used.
- Deploy the current Firestore rules and indexes.
- Remember that server SDK access can bypass rules; client-side access cannot.

### Wallet connection issues

- Clear browser cache and retry.
- Confirm the correct chain/network is selected.
- Try a different wallet extension.

## Need help?

Use the in-app assistant for product guidance, or inspect the relevant docs first:

- [NEXT_STEPS.md](./NEXT_STEPS.md) — execution priorities
- [GLOSSARY.md](./GLOSSARY.md) — controlled vocabulary
- [API.md](./API.md) — API routes
- [MULTIHOPPER_PLAN.md](./MULTIHOPPER_PLAN.md) — payout-router integration plan
