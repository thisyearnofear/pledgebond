/**
 * Delegated agent spend sessions — the "allowance" half of agentic payments.
 *
 * x402 is stateless: every call carries its own payment. Real agents need a
 * bounded standing budget they can draw against without a signature per call
 * (the pairing Solana's agentic-payments docs describe: x402 per-call + a
 * capped delegation). This module implements that on top of x402:
 *
 *   1. A payer deposits USDC once via the standard x402 `exact` flow to
 *      POST /api/agent/spend-session?usdc=N (settled on-chain to the
 *      treasury ATA, same facilitator as per-call payments).
 *   2. The server issues a session secret (doc id in `agentSpendSessions`)
 *      carrying a budget = deposit + loyalty bonus, an expiry, and a ledger.
 *   3. Agent calls to the paid endpoints include `x-agent-session: <id>`.
 *      withAgentPayment debits the ledger atomically (Firestore transaction)
 *      instead of demanding a fresh x402 payment.
 *   4. When the budget is exhausted or the session expires/revokes, calls
 *      fall back to the normal per-call payment rails.
 *
 * This is a custodial stored-value budget (the deposit already sits in the
 * treasury ATA), which is the honest MVP of an on-chain allowance — a future
 * version can move the budget into a program-owned escrow account.
 *
 * Loyalty: each prior session by the same payer adds +5% bonus budget,
 * capped at +25% — repeat agents get more runway for the same deposit.
 */

import { randomBytes } from "crypto";
import { db } from "./firebase/serverOnly";
import { usdToAtomic } from "./x402/solanaX402";

const COLLECTION = "agentSpendSessions";
const OWNER_STATS = "agentSpendSessionOwners";
const TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const BONUS_BPS_PER_SESSION = 500; // +5%
const MAX_BONUS_BPS = 2500; // +25%

function toBigInt(value) {
  try {
    return BigInt(String(value ?? "0"));
  } catch {
    return 0n;
  }
}

/**
 * Create a spend session after a confirmed x402 deposit.
 *
 * @param {{ owner: string, depositUsd: number, depositTx: string|null }} args
 * @returns {Promise<object>} session record (never includes other sessions)
 */
export async function createSpendSession({ owner, depositUsd, depositTx }) {
  const depositAtomic = toBigInt(usdToAtomic(depositUsd));
  if (depositAtomic <= 0n) {
    throw new Error("deposit must be a positive USD amount");
  }

  const sessionId = randomBytes(24).toString("hex"); // 192-bit bearer secret
  const ref = db.collection(COLLECTION).doc(sessionId);
  const statsRef = db.collection(OWNER_STATS).doc(owner);

  const result = await db.runTransaction(async (tx) => {
    const statsSnap = await tx.get(statsRef);
    const priorSessions = statsSnap.exists
      ? Number(statsSnap.data().sessionsCreated || 0)
      : 0;
    const bonusBps = Math.min(
      MAX_BONUS_BPS,
      priorSessions * BONUS_BPS_PER_SESSION
    );
    const budgetAtomic =
      depositAtomic + (depositAtomic * BigInt(bonusBps)) / 10000n;

    const now = new Date();
    const record = {
      id: sessionId,
      owner,
      depositAtomic: depositAtomic.toString(),
      budgetAtomic: budgetAtomic.toString(),
      bonusBps,
      spentAtomic: "0",
      callsUsed: 0,
      status: "active",
      depositTx: depositTx || null,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + TTL_MS).toISOString(),
      lastUsedAt: null,
    };
    tx.set(ref, record);
    tx.set(
      statsRef,
      {
        sessionsCreated: priorSessions + 1,
        totalDepositedAtomic:
          toBigInt(statsSnap.exists ? statsSnap.data().totalDepositedAtomic : "0") +
          depositAtomic,
        updatedAt: now.toISOString(),
      },
      { merge: true }
    );
    return record;
  });

  return result;
}

/**
 * Atomically debit `priceUsd` from a session. Returns the updated ledger
 * position, or null when the session can't cover the call (missing,
 * revoked, expired, or insufficient budget). Never serves on a failed debit.
 */
export async function debitSpendSession(sessionId, priceUsd) {
  if (!sessionId || typeof sessionId !== "string") return null;
  const priceAtomic = toBigInt(usdToAtomic(priceUsd));
  if (priceAtomic <= 0n) return null;

  const ref = db.collection(COLLECTION).doc(sessionId);
  try {
    return await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) return null;
      const s = snap.data();
      if (s.status !== "active") return null;
      if (s.expiresAt && new Date(s.expiresAt).getTime() < Date.now()) {
        tx.set(ref, { status: "expired" }, { merge: true });
        return null;
      }
      const spent = toBigInt(s.spentAtomic);
      const budget = toBigInt(s.budgetAtomic);
      if (spent + priceAtomic > budget) {
        if (spent >= budget) {
          tx.set(ref, { status: "exhausted" }, { merge: true });
        }
        return null;
      }
      const nextSpent = spent + priceAtomic;
      const callsUsed = Number(s.callsUsed || 0) + 1;
      tx.set(
        ref,
        {
          spentAtomic: nextSpent.toString(),
          callsUsed,
          lastUsedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      return {
        remainingAtomic: (budget - nextSpent).toString(),
        budgetAtomic: budget.toString(),
        callsUsed,
      };
    });
  } catch {
    // Firestore unavailable — fail closed, caller falls back to paid rails.
    return null;
  }
}

/** Read a session for status display. The id itself is the bearer secret. */
export async function getSpendSession(sessionId) {
  if (!sessionId || typeof sessionId !== "string") return null;
  try {
    const snap = await db.collection(COLLECTION).doc(sessionId).get();
    if (!snap.exists) return null;
    const s = snap.data();
    return {
      id: s.id,
      owner: s.owner,
      depositUsd: Number(toBigInt(s.depositAtomic)) / 1e6,
      budgetUsd:
        Number(toBigInt(s.budgetAtomic)) / 1e6,
      spentUsd: Number(toBigInt(s.spentAtomic)) / 1e6,
      remainingUsd:
        (Number(toBigInt(s.budgetAtomic)) - Number(toBigInt(s.spentAtomic))) / 1e6,
      bonusBps: s.bonusBps || 0,
      callsUsed: s.callsUsed || 0,
      status: s.status,
      expiresAt: s.expiresAt,
      depositTx: s.depositTx,
      createdAt: s.createdAt,
    };
  } catch {
    return null;
  }
}

/** Revoke a session. Requires the owner pubkey to match. */
export async function revokeSpendSession(sessionId, owner) {
  if (!sessionId || typeof sessionId !== "string" || !owner) return false;
  const ref = db.collection(COLLECTION).doc(sessionId);
  try {
    return await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists || snap.data().owner !== owner) return false;
      tx.set(ref, { status: "revoked" }, { merge: true });
      return true;
    });
  } catch {
    return false;
  }
}
