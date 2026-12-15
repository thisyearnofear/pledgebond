/**
 * Quad-rail agent payment middleware.
 *
 * Agent endpoints accept four payment rails, checked in order:
 *   1. Delegated spend session — `x-agent-session: <id>` header debits a
 *      prepaid, capped, expiring budget (lib/agentSpendSession.js). No
 *      signature needed per call; this is the agent "allowance" rail.
 *   2. MPP charge/pull — `Authorization: Payment` credential, settled by
 *      @solana/pay-kit (Solana Foundation SDK) in canonical devnet USDC.
 *      Browser clients that present no credential but prefer HTML get
 *      pay-kit's interactive payment page instead of the JSON 402.
 *   3. x402 `exact` on Solana devnet — PAYMENT-SIGNATURE header carrying a
 *      base64 PaymentPayload (lib/x402/solanaX402.js)
 *   4. Legacy Arc nanopayment — EIP-3009 authorization receipts via
 *      `x-nanopayment-receipt` / `payment-signature` headers (lib/nanopayment.js)
 *
 * Rails 3 and 4 share the `payment-signature` header name, so we disambiguate
 * by payload shape: x402 sends base64 JSON with `x402Version`; the Arc rail
 * sends a hex signature. Unpaid API requests get the legacy 402, which also
 * advertises the Solana x402 rail via the standard PAYMENT-REQUIRED header.
 *
 * A presented-but-unusable session secret or MPP credential fails closed —
 * we never silently fall back to charging a caller who chose a rail.
 */

import { withNanopayment } from "./nanopayment";
import { withSolanaX402, isX402PaymentRequest } from "./x402/solanaX402";
import { debitSpendSession, getSpendSession } from "./agentSpendSession";
import { isMppPaymentRequest, runMppRail, sendPayKitResponse, isPayKitHtmlResponse } from "./paykit";
import { logActivity } from "@/utils/activityLogger";

/**
 * Fire-and-forget: record a settled agent payment in the global activities
 * feed so agent spend shows up alongside the product's other on-chain events.
 * Never blocks or fails the request.
 */
async function recordAgentPayment(req, amountUsd) {
  const np = req.nanopayment;
  if (!np) return;
  const rail =
    np.verificationStatus === "session"
      ? "spend-session"
      : np.mpp
        ? "mpp"
        : np.network === "solana-devnet" || np.network === "solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1"
          ? "x402"
          : "arc";
  logActivity({
    type: "agent_payment",
    userHandle: np.payer || "agent-payer",
    description: `Agent API call paid $${amountUsd} USDC on ${np.network || "solana-devnet"} via ${rail}${np.txHash ? ` — tx ${String(np.txHash).slice(0, 12)}…` : ""}`,
    amount: amountUsd,
    metadata: {
      txHash: np.txHash || null,
      network: np.network || null,
      rail,
      endpoint: req.url || null,
      sessionId: np.spendSession?.id || null,
    },
  }).catch(() => {});
}

/** Wrap the agent handler so every rail logs its settlement the same way. */
function withPaymentLogging(handler, amountUsd) {
  return async (req, res) => {
    try {
      return await handler(req, res);
    } finally {
      await recordAgentPayment(req, amountUsd);
    }
  };
}

const sendWebResponse = sendPayKitResponse;
const isHtmlResponse = isPayKitHtmlResponse;

function prefersHtml(req) {
  const accept = req.headers?.accept;
  return typeof accept === "string" && accept.includes("text/html");
}

/**
 * @param {Function} handler
 * @param {number} amountUsd
 * @param {object} [options] forwarded to withNanopayment (e.g. serverSponsored)
 */
export function withAgentPayment(handler, amountUsd, options = {}) {
  handler = withPaymentLogging(handler, amountUsd);
  const solanaRail = withSolanaX402(handler, {
    amountUsd,
    description: options.description,
  });
  const legacyRail = withNanopayment(handler, amountUsd, options);

  return async (req, res) => {
    const sessionId = req.headers?.["x-agent-session"];
    if (sessionId && typeof sessionId === "string") {
      const debit = await debitSpendSession(sessionId, amountUsd);
      if (debit) {
        req.nanopayment = {
          amount: amountUsd,
          txHash: null,
          network: "solana-devnet",
          verificationStatus: "session",
          testMode: false,
          spendSession: {
            id: sessionId,
            remainingUsd: Number(debit.remainingAtomic) / 1e6,
            callsUsed: debit.callsUsed,
          },
        };
        return handler(req, res);
      }
      // Distinguish "no such session" from "session can't cover this call"
      // so the error message is honest either way.
      const session = await getSpendSession(sessionId);
      const reason = !session
        ? "unknown or revoked session"
        : session.status !== "active"
          ? `session is ${session.status}`
          : "session budget exhausted or expired";
      return res.status(402).json({
        error: "Spend session rejected",
        message: `x-agent-session ${reason}. Pay per call via x402 or fund a new session at POST /api/agent/spend-session.`,
        status: "session_rejected",
      });
    }

    // MPP rail — only engage when the client presents a credential, or when
    // an unpaid browser request would benefit from the HTML pay page.
    if (isMppPaymentRequest(req) || prefersHtml(req)) {
      try {
        const mpp = await runMppRail(req, amountUsd);
        if (mpp.kind === "granted") {
          for (const [k, v] of Object.entries(mpp.settleHeaders || {})) {
            res.setHeader(k, v);
          }
          req.nanopayment = {
            amount: amountUsd,
            txHash: mpp.payment?.transaction || null,
            network: "solana-devnet",
            payer: mpp.payment?.payer || null,
            verified: true,
            verificationStatus: "settled",
            mpp: true,
            protocol: mpp.payment?.protocol,
          };
          return handler(req, res);
        }
        if (mpp.kind === "respond") {
          // With a credential, a denial is a real rejection — send it.
          // Without one (browser probe), only hijack for HTML pay pages;
          // API clients fall through to the richer dual-rail 402.
          if (isMppPaymentRequest(req) || (await isHtmlResponse(mpp.response))) {
            return sendWebResponse(res, mpp.response);
          }
        }
      } catch (err) {
        console.error("[paykit] MPP rail failed:", err?.message || err);
        if (isMppPaymentRequest(req)) {
          return res.status(503).json({
            error: "MPP payment verification unavailable",
            details: "The MPP rail could not verify this payment. No request was served.",
            status: "verification_unavailable",
          });
        }
        // Unpaid/browser path: fall through to the other rails.
      }
    }

    if (isX402PaymentRequest(req)) {
      return solanaRail(req, res);
    }
    return legacyRail(req, res);
  };
}
