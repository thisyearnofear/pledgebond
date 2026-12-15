/**
 * MPP (Machine Payments Protocol) rail via @solana/pay-kit — the Solana
 * Foundation's official agentic-payments SDK.
 *
 * Sits alongside the custom x402 `exact` rail (lib/x402/solanaX402.js) and
 * the legacy Arc EIP-3009 rail (lib/nanopayment.js). MPP uses HTTP auth
 * semantics instead of payment headers:
 *   challenge:  402 + WWW-Authenticate: Payment ...
 *   credential: Authorization: Payment <base64 {challenge, payload}>
 *   receipt:    Payment-Receipt header on the 2xx
 *
 * `charge/pull` flow: the client signs an SPL transfer (canonical devnet
 * USDC — pay-kit settles named stablecoins only), the operator signer
 * co-signs as fee payer, broadcasts, confirms, and emits the receipt.
 * Browser clients get pay-kit's own interactive payment page (Wallet
 * Standard "Continue with Solana") for free via PaymentRespond.
 *
 * Env:
 *   SOLANA_X402_KEY            reused as the MPP operator signer (fee payer)
 *   SOLANA_X402_RPC_URL / SOLANA_RPC_URL / public devnet — RPC
 *   PAY_KIT_MPP_SECRET         HMAC secret binding challenges (falls back to
 *                              a key-derived value so restarts stay stable)
 *
 * Disabled (returns null) when SOLANA_X402_KEY is unset.
 */

import { createPayKit, Signer, usd } from "@solana/pay-kit";
import { createHash } from "crypto";

const DEVNET_RPC = "https://api.devnet.solana.com";

let payPromise = null;

async function build() {
  const key = process.env.SOLANA_X402_KEY;
  if (!key) return null;

  const signer = await Signer.base58(key);
  const operatorAddress = signer.pubkey;
  const rpcUrl =
    process.env.SOLANA_X402_RPC_URL ||
    process.env.SOLANA_RPC_URL ||
    DEVNET_RPC;
  // Stable across restarts without a dedicated env var: derive from the
  // operator key so challenges can't be forged across deploys.
  const challengeBindingSecret =
    process.env.PAY_KIT_MPP_SECRET ||
    createHash("sha256").update(`mpp:${key}`).digest("hex");

  return createPayKit({
    accept: ["mpp"],
    network: "devnet",
    operator: { signer, recipient: operatorAddress, feePayer: true },
    rpcUrl,
    mpp: { challengeBindingSecret },
    preflight: false,
  });
}

export function getPayKit() {
  if (!payPromise) payPromise = build();
  return payPromise;
}

/** Test hook — clears the cached instance. */
export function resetPayKit() {
  payPromise = null;
}

/** True when the request carries an MPP `Authorization: Payment` credential. */
export function isMppPaymentRequest(req) {
  const auth = req?.headers?.authorization;
  return typeof auth === "string" && /^payment\s/i.test(auth.trim());
}

/** Convert a Next.js-ish req into a web-standard Request for pay-kit. */
export function toWebRequest(req) {
  const proto = req.headers?.["x-forwarded-proto"] || "http";
  const host = req.headers?.host || "localhost:3000";
  const url = `${proto}://${host}${req.url || "/"}`;
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers || {})) {
    if (v == null) continue;
    headers.set(k, Array.isArray(v) ? v.join(", ") : String(v));
  }
  return new Request(url, { method: req.method || "GET", headers });
}

/** Pipe a web-standard Response (pay-kit challenge/payment page) into res. */
export async function sendPayKitResponse(res, response) {
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() !== "content-type") res.setHeader(key, value);
  });
  res.setHeader("content-type", response.headers.get("content-type") || "application/json");
  res.status(response.status);
  const text = await response.text();
  const ct = response.headers.get("content-type") || "";
  if (ct.includes("json")) {
    try {
      return res.json(JSON.parse(text));
    } catch {
      /* fall through to raw send */
    }
  }
  return res.send(text);
}

/** True when a web Response is the interactive HTML payment page. */
export async function isPayKitHtmlResponse(response) {
  return (response.headers.get("content-type") || "").includes("text/html");
}

/**
 * Run the MPP rail for `amountUsd`.
 *
 * @returns
 *   { kind: "granted", payment, settleHeaders } — verified + settled; merge
 *     settleHeaders into the response and set req.nanopayment
 *   { kind: "respond", response }              — send this Response verbatim
 *     (MPP HTML payment page or JSON challenge)
 *   { kind: "unavailable" }                    — pay-kit not configured
 */
export async function runMppRail(req, amountUsd) {
  const pay = await getPayKit();
  if (!pay) return { kind: "unavailable" };

  const gate = usd(amountUsd.toFixed(2));
  const result = await pay.requirePayment(toWebRequest(req), gate);

  if (result.status === 200) {
    // Fixed-price charge: settlement already happened inside requirePayment.
    return {
      kind: "granted",
      payment: result.payment,
      settleHeaders: result.payment?.settlementHeaders || {},
    };
  }
  if ("respond" in result) {
    return { kind: "respond", response: result.respond };
  }
  return { kind: "respond", response: result.response };
}
