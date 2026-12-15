/**
 * End-to-end x402-on-Solana test against a running dev server.
 *
 * Uses the official @x402/svm client + a funded devnet keypair as payer —
 * the same protocol path the browser wallet client takes, minus the wallet.
 *
 * Prerequisites:
 *   - `pnpm dev` running on :3000
 *   - SOLANA_X402_KEY funded on devnet (server facilitator + treasury)
 *   - NEXT_PUBLIC_SOLANA_USDC_MINT set (run setup-solana-x402-devnet.mjs)
 *   - PAYER_KEY_BASE58 env or .env.local entry: a devnet keypair holding
 *     devnet-USDC (get some via POST /api/devnet/faucet first)
 *
 * Usage: node scripts/test-solana-x402.mjs [path] [apiKey]
 *   path   e.g. /api/agent/scout?fresh=1   (default)
 *   apiKey AGENT_API_KEY value             (or reads .env.local)
 */

import bs58 from "bs58";

// Run with: node --env-file=.env.local scripts/test-solana-x402.mjs
const BASE = process.env.TEST_BASE_URL || "http://localhost:3000";
const ROUTE = process.argv[2] || "/api/agent/scout?fresh=1";
const METHOD = (process.argv[3] || "GET").toUpperCase();
const API_KEY = process.argv[4] || process.env.AGENT_API_KEY || "";
const PAYER_KEY = process.env.PAYER_KEY_BASE58;

if (!PAYER_KEY) {
  console.error("Set PAYER_KEY_BASE58 to a funded devnet keypair (base58 secret key).");
  process.exit(1);
}

const { x402Client } = await import("@x402/core/client");
const { registerExactSvmScheme } = await import("@x402/svm/exact/client");
const { toClientSvmSigner } = await import("@x402/svm");
const { createKeyPairSignerFromBytes } = await import("@solana/kit");

const secretBytes = bs58.decode(PAYER_KEY);
const kitSigner = await createKeyPairSignerFromBytes(secretBytes);
const x402 = new x402Client();
x402.setSpendControls(false); // devnet test mint isn't in the default allowlist
registerExactSvmScheme(x402, { signer: toClientSvmSigner(kitSigner) });
const client = x402;

const headers = { "x-api-key": API_KEY };

console.log(`→ GET ${BASE}${ROUTE}`);
const first = await fetch(`${BASE}${ROUTE}`, { method: METHOD, headers });
console.log("status:", first.status);

if (first.status !== 402) {
  console.log(await first.text());
  process.exit(first.ok ? 0 : 1);
}

const requiredHeader = first.headers.get("payment-required");
if (!requiredHeader) {
  console.error("No PAYMENT-REQUIRED header — Solana rail not offered.");
  process.exit(1);
}
const paymentRequired = JSON.parse(Buffer.from(requiredHeader, "base64").toString("utf8"));
console.log("offer:", JSON.stringify(paymentRequired.accepts, null, 2));

const payload = await client.createPaymentPayload(paymentRequired);
const signatureHeader = Buffer.from(JSON.stringify(payload)).toString("base64");

console.log("→ retrying with PAYMENT-SIGNATURE…");
const second = await fetch(`${BASE}${ROUTE}`, {
  method: METHOD,
  headers: { ...headers, "payment-signature": signatureHeader },
});
console.log("status:", second.status);
const paymentResponse = second.headers.get("payment-response");
if (paymentResponse) {
  console.log("PAYMENT-RESPONSE:", Buffer.from(paymentResponse, "base64").toString("utf8"));
}
const body = await second.json().catch(() => null);
console.log(JSON.stringify(body, null, 2).slice(0, 3000));
process.exit(second.ok ? 0 : 1);
