/**
 * x402 `exact` scheme on Solana — self-facilitated.
 *
 * PledgeBond agent APIs already accept EIP-3009 nanopayments on Arc
 * (lib/nanopayment.js). This module adds a second rail: the official x402 v2
 * protocol with the SVM `exact` scheme on Solana devnet, settled in an SPL
 * token (devnet USDC mint). We act as our own facilitator — the spec allows
 * self-facilitation — so the fee-payer keypair that sponsors transactions is
 * the same server-held key that receives payment.
 *
 * Flow (paymentFlow "upfront"):
 *   1. Client calls an agent endpoint with no payment header.
 *   2. We return 402 + PAYMENT-REQUIRED (base64 JSON PaymentRequired) whose
 *      accepts[] entry carries scheme "exact", the devnet CAIP-2 network,
 *      payTo (treasury ATA owner), asset (devnet USDC mint), atomic amount,
 *      and extra.feePayer / extra.recentBlockhash.
 *   3. Client builds a versioned transaction with a single SPL
 *      TransferChecked to payTo's ATA, signs with their wallet (fee-payer
 *      slot left empty), and retries with PAYMENT-SIGNATURE.
 *   4. processHTTPRequest verifies the payload through our in-process
 *      facilitator and, for "upfront" flow, settles it (adds the fee-payer
 *      signature, broadcasts, confirms) BEFORE the handler runs.
 *   5. We echo PAYMENT-RESPONSE and invoke the handler; the Solana signature
 *      lands in req.nanopayment.txHash so agent responses report the real
 *      settlement transaction.
 *
 * Env:
 *   SOLANA_X402_KEY            base58 64-byte secret key — fee payer + treasury
 *   SOLANA_X402_MINT           devnet SPL mint address (falls back to
 *                              NEXT_PUBLIC_SOLANA_USDC_MINT)
 *   SOLANA_X402_RPC_URL        optional RPC override (falls back to
 *                              SOLANA_RPC_URL, then public devnet)
 *
 * When SOLANA_X402_KEY or the mint is unset the rail is disabled and callers
 * fall back to the legacy Arc-only 402.
 */

import { x402Facilitator } from "@x402/core/facilitator";
import { x402ResourceServer, x402HTTPResourceServer } from "@x402/core/server";
import { ExactSvmScheme } from "@x402/svm/exact/server";
import { registerExactSvmScheme } from "@x402/svm/exact/facilitator";
import { toFacilitatorSvmSigner } from "@x402/svm";

export const SOLANA_X402_NETWORK = "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1"; // devnet CAIP-2
export const SOLANA_X402_NETWORK_LABEL = "solana-devnet";
const DEFAULT_DEVNET_RPC = "https://api.devnet.solana.com";
const USDC_DECIMALS = 6;

function config() {
  return {
    key: process.env.SOLANA_X402_KEY || null,
    mint: process.env.SOLANA_X402_MINT || process.env.NEXT_PUBLIC_SOLANA_USDC_MINT || null,
    rpcUrl:
      process.env.SOLANA_X402_RPC_URL ||
      process.env.SOLANA_RPC_URL ||
      DEFAULT_DEVNET_RPC,
  };
}

export function isSolanaX402Configured() {
  const c = config();
  return Boolean(c.key && c.mint);
}

/** USD decimal → atomic token units (6 decimals). */
export function usdToAtomic(amountUsd) {
  return String(Math.round(Number(amountUsd) * 10 ** USDC_DECIMALS));
}

let stackPromise = null;

async function buildStack() {
  const c = config();
  if (!c.key || !c.mint) return null;

  const { createKeyPairSignerFromBytes } = await import("@solana/kit");
  const bs58 = (await import("bs58")).default;

  const secretBytes = bs58.decode(c.key);
  // kit's createKeyPairSignerFromBytes takes the full 64-byte ed25519
  // private key (seed || pubkey) — the same layout web3.js Keypair uses.
  const kitSigner = await createKeyPairSignerFromBytes(secretBytes);

  const facilitatorSigner = toFacilitatorSvmSigner(kitSigner, {
    defaultRpcUrl: c.rpcUrl,
  });

  const facilitator = new x402Facilitator();
  registerExactSvmScheme(facilitator, {
    signer: facilitatorSigner,
    networks: SOLANA_X402_NETWORK,
  });

  // In-process FacilitatorClient — no separate /verify /settle HTTP service.
  const localClient = {
    verify: (paymentPayload, paymentRequirements) =>
      facilitator.verify(paymentPayload, paymentRequirements),
    settle: (paymentPayload, paymentRequirements) =>
      facilitator.settle(paymentPayload, paymentRequirements),
    getSupported: async () => {
      const s = facilitator.getSupported();
      return { kinds: s.kinds, extensions: s.extensions, signers: s.signers };
    },
  };

  const resourceServer = new x402ResourceServer(localClient);
  resourceServer.register(SOLANA_X402_NETWORK, new ExactSvmScheme({ rpcUrl: c.rpcUrl }));

  const payTo = facilitatorSigner.getAddresses()[0];
  return { facilitator, resourceServer, payTo: String(payTo), mint: c.mint, rpcUrl: c.rpcUrl };
}

function getStack() {
  if (!stackPromise) stackPromise = buildStack();
  return stackPromise;
}

/** Test hook — clears the cached stack (used by tests). */
export function resetSolanaX402Stack() {
  stackPromise = null;
}

/**
 * True when the request carries an x402 v2 PAYMENT-SIGNATURE payload.
 * The legacy Arc rail also uses a `payment-signature` header, so we sniff
 * the payload: x402 sends base64 JSON with x402Version + payload.transaction.
 */
export function isX402PaymentRequest(req) {
  const header = req?.headers?.["payment-signature"];
  if (!header || typeof header !== "string") return false;
  try {
    const decoded = Buffer.from(header, "base64").toString("utf8");
    const parsed = JSON.parse(decoded);
    return (
      parsed &&
      typeof parsed.x402Version === "number" &&
      parsed.payload &&
      typeof parsed.payload.transaction === "string"
    );
  } catch {
    return false;
  }
}

function pathnameOf(req) {
  try {
    return new URL(req.url, "http://localhost").pathname;
  } catch {
    return req.url || "/";
  }
}

function nextAdapter(req) {
  return {
    getHeader: (name) => {
      const value = req.headers?.[name.toLowerCase()];
      return Array.isArray(value) ? value[0] : value;
    },
    getMethod: () => req.method || "GET",
    getPath: () => pathnameOf(req),
    getUrl: () => req.url || pathnameOf(req),
    getAcceptHeader: () => {
      const value = req.headers?.accept;
      return Array.isArray(value) ? value[0] : value || "";
    },
    getUserAgent: () => {
      const value = req.headers?.["user-agent"];
      return Array.isArray(value) ? value[0] : value || "";
    },
    getQueryParams: () => req.query || {},
    getQueryParam: (name) => req.query?.[name],
    getBody: () => req.body,
  };
}

function routeConfigFor(stack, pathname, amountUsd, description) {
  // amountUsd may be a number or a DynamicPrice-style function of the
  // HTTP request context (used by /api/agent/spend-session for variable
  // deposit sizes). Functions receive the x402 HTTPRequestContext.
  const price =
    typeof amountUsd === "function"
      ? async (ctx) => {
          const usd = amountUsd(ctx);
          return { asset: stack.mint, amount: usdToAtomic(usd) };
        }
      : { asset: stack.mint, amount: usdToAtomic(amountUsd) };
  const priceLabel =
    typeof amountUsd === "function" ? "the quoted deposit" : `${amountUsd} USDC`;
  return {
    [pathname]: {
      accepts: [
        {
          scheme: "exact",
          payTo: stack.payTo,
          price,
          network: SOLANA_X402_NETWORK,
          // "upfront": verify + settle before the handler runs, so a failed
          // agent call can never serve an unpaid request and the Solana
          // signature is available to the handler via settlement metadata.
          extra: { paymentFlow: "upfront" },
        },
      ],
      description: description || "PledgeBond agent API — x402 payment in devnet USDC",
      unpaidResponseBody: () => ({
        contentType: "application/json",
        body: {
          error: "Payment Required",
          message: `This endpoint accepts x402 payments of ${priceLabel} on Solana devnet.`,
          instructions: {
            step1: "Read the PAYMENT-REQUIRED header (base64 JSON)",
            step2: "Build a TransferChecked tx to payTo's ATA, sign with your wallet, leave the feePayer slot empty",
            step3: "Retry with the signed tx base64-encoded in the PAYMENT-SIGNATURE header",
          },
          network: SOLANA_X402_NETWORK_LABEL,
          mint: stack.mint,
          payTo: stack.payTo,
          ...(typeof amountUsd === "number" ? { priceUSD: amountUsd } : {}),
          status: "payment_required",
        },
      }),
    },
  };
}

async function httpServerFor(stack, pathname, amountUsd, description) {
  const http = new x402HTTPResourceServer(
    stack.resourceServer,
    routeConfigFor(stack, pathname, amountUsd, description)
  );
  await http.initialize();
  return http;
}

function writeHttpResult(res, result) {
  const { status, headers = {}, body, isHtml } = result;
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() !== "content-type") res.setHeader(key, value);
  }
  res.status(status);
  if (isHtml) return res.send(typeof body === "string" ? body : JSON.stringify(body ?? {}));
  return res.json(body ?? {});
}

/**
 * Build the PAYMENT-REQUIRED offer for a path without consuming a payment.
 * Used to advertise the Solana rail inside the legacy Arc 402 response.
 * Returns { headers, paymentRequired } or null when unconfigured.
 */
export async function buildSolanaPaymentOffer(pathname, amountUsd, description) {
  const stack = await getStack();
  if (!stack) return null;
  try {
    const http = await httpServerFor(stack, pathname, amountUsd, description);
    const result = await http.processHTTPRequest({
      adapter: {
        getHeader: () => undefined,
        getMethod: () => "GET",
        getPath: () => pathname,
        getUrl: () => pathname,
        getAcceptHeader: () => "application/json",
        getUserAgent: () => "pledgebond-server",
      },
      path: pathname,
      method: "GET",
      paymentHeader: undefined,
    });
    if (result.type !== "payment-error") return null;
    const requiredHeader = result.response.headers?.["PAYMENT-REQUIRED"];
    let paymentRequired = null;
    if (requiredHeader) {
      try {
        paymentRequired = JSON.parse(Buffer.from(requiredHeader, "base64").toString("utf8"));
      } catch {
        paymentRequired = null;
      }
    }
    return { headers: result.response.headers || {}, paymentRequired };
  } catch (err) {
    console.warn("[x402-solana] failed to build payment offer:", err?.message);
    return null;
  }
}

/**
 * Middleware: protect `handler` with the Solana x402 rail.
 *
 * @param {Function} handler  (req, res) => void — the real agent handler
 * @param {object} opts
 * @param {number} opts.amountUsd  price in USD (6-decimal USDC)
 * @param {string} [opts.description]
 */
export function withSolanaX402(handler, { amountUsd, description } = {}) {
  return async (req, res) => {
    const stack = await getStack();
    if (!stack) {
      return res.status(503).json({
        error: "Solana payments unavailable",
        message: "SOLANA_X402_KEY / mint are not configured on this deployment.",
        status: "unavailable",
      });
    }

    const pathname = pathnameOf(req);
    let http;
    try {
      http = await httpServerFor(stack, pathname, amountUsd, description);
    } catch (err) {
      console.error("[x402-solana] resource server init failed:", err);
      return res.status(503).json({
        error: "Payment verification unavailable",
        details: "Could not initialize the x402 resource server.",
        status: "verification_unavailable",
      });
    }

    let result;
    try {
      result = await http.processHTTPRequest({
        adapter: nextAdapter(req),
        path: pathname,
        method: req.method || "GET",
        paymentHeader: req.headers?.["payment-signature"],
      });
    } catch (err) {
      console.error("[x402-solana] payment processing failed:", err);
      return res.status(503).json({
        error: "Payment verification unavailable",
        details: "The payment could not be verified. No request was served.",
        status: "verification_unavailable",
      });
    }

    if (result.type === "payment-error") {
      return writeHttpResult(res, result.response);
    }

    if (result.type === "no-payment-required") {
      return handler(req, res);
    }

    // payment-verified — upfront flow already settled on-chain.
    const settlement = result.beforeHandlerSettlement;
    req.x402 = {
      paymentPayload: result.paymentPayload,
      paymentRequirements: result.paymentRequirements,
      settlement,
    };
    // Handlers read req.nanopayment for agentInfo (amount/txHash/network);
    // surface the real Solana settlement signature through the same shape.
    req.nanopayment = {
      // paymentRequirements.amount is atomic units (6 decimals); prefer it
      // over amountUsd so dynamic-price routes report what was actually paid.
      amount:
        result.paymentRequirements?.amount != null
          ? Number(result.paymentRequirements.amount) / 10 ** USDC_DECIMALS
          : typeof amountUsd === "number"
            ? amountUsd
            : null,
      txHash: settlement?.result?.transaction || settlement?.transaction || null,
      network: SOLANA_X402_NETWORK_LABEL,
      payer:
        result.paymentPayload?.payload?.payer || settlement?.result?.payer || null,
      verified: true,
      verificationStatus: "settled",
      x402: true,
      settlement,
    };

    if (settlement && typeof http.createCompletedSettlementHeaders === "function") {
      try {
        const headers = http.createCompletedSettlementHeaders(
          settlement,
          res.getHeader ? res.getHeader("cache-control") : null
        );
        for (const [key, value] of Object.entries(headers || {})) {
          res.setHeader(key, value);
        }
      } catch (err) {
        console.warn("[x402-solana] failed to set PAYMENT-RESPONSE headers:", err?.message);
      }
    }

    return handler(req, res);
  };
}
