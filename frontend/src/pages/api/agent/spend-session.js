/**
 * POST   /api/agent/spend-session?usdc=N — open a delegated agent budget.
 *        x402 `exact` payment on Solana devnet (dynamic price = deposit).
 *        Returns a session secret; spend it via `x-agent-session` header.
 * GET    /api/agent/spend-session?id=<secret> — session status/ledger.
 * DELETE /api/agent/spend-session?id=<secret>&owner=<pubkey> — revoke.
 *
 * The deposit settles on-chain to the same treasury ATA as per-call agent
 * payments; the session ledger is the custodial allowance agents draw
 * against without signing per call. See lib/agentSpendSession.js.
 */

import { withSolanaX402 } from "@/lib/x402/solanaX402";
import {
  createSpendSession,
  getSpendSession,
  revokeSpendSession,
} from "@/lib/agentSpendSession";

const MIN_DEPOSIT_USD = 0.5;
const MAX_DEPOSIT_USD = 100;
const DEFAULT_DEPOSIT_USD = 1;

function depositUsdFromContext(ctx) {
  const raw = ctx?.adapter?.getQueryParam?.("usdc");
  const parsed = raw == null ? DEFAULT_DEPOSIT_USD : Number(raw);
  if (!Number.isFinite(parsed)) return DEFAULT_DEPOSIT_USD;
  return Math.min(MAX_DEPOSIT_USD, Math.max(MIN_DEPOSIT_USD, parsed));
}

async function createHandler(req, res) {
  const payment = req.nanopayment || {};
  const owner = payment.payer;
  if (!owner) {
    return res.status(402).json({
      error: "Payment required",
      message: "Could not determine the payer for this deposit.",
      status: "payment_required",
    });
  }

  try {
    const session = await createSpendSession({
      owner,
      depositUsd: payment.amount ?? DEFAULT_DEPOSIT_USD,
      depositTx: payment.txHash,
    });
    return res.status(201).json({
      success: true,
      session: {
        id: session.id,
        owner,
        depositUsd: Number(session.depositAtomic) / 1e6,
        budgetUsd: Number(session.budgetAtomic) / 1e6,
        bonusBps: session.bonusBps,
        expiresAt: session.expiresAt,
        depositTx: session.depositTx,
      },
      usage:
        "Send header `x-agent-session: <id>` on agent API calls to spend this budget instead of paying per call.",
      settlement: {
        transaction: payment.txHash,
        network: payment.network,
      },
    });
  } catch (err) {
    console.error("[spend-session] create failed:", err);
    return res.status(500).json({
      error: "Could not create spend session",
      details: err?.message || "unknown",
      status: "error",
    });
  }
}

async function statusHandler(req, res) {
  const session = await getSpendSession(req.query?.id);
  if (!session) {
    return res.status(404).json({ error: "Session not found", status: "not_found" });
  }
  return res.status(200).json({ success: true, session });
}

async function revokeHandler(req, res) {
  const { id, owner } = req.query || {};
  const ok = await revokeSpendSession(id, owner);
  if (!ok) {
    return res.status(403).json({
      error: "Revocation failed",
      message: "Session not found or owner mismatch.",
      status: "forbidden",
    });
  }
  return res.status(200).json({ success: true, revoked: id });
}

export default async function handler(req, res) {
  if (req.method === "POST") {
    // x402-paid deposit; the quoted price comes from ?usdc= on both the
    // 402 offer and the settled amount, so they can't diverge.
    // Public pay-per-call surface: the x402 deposit payment is the auth.
    return withSolanaX402(createHandler, {
      amountUsd: depositUsdFromContext,
      description: "PledgeBond agent spend-session deposit (devnet USDC)",
    })(req, res);
  }
  if (req.method === "GET") return statusHandler(req, res);
  if (req.method === "DELETE") return revokeHandler(req, res);
  res.setHeader("Allow", "POST, GET, DELETE");
  return res.status(405).json({ error: "Method not allowed" });
}
