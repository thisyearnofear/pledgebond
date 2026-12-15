/**
 * Tests for lib/agentSpendSession — delegated agent spend budgets.
 *
 * Sessions are prepaid (x402 deposit) and debited atomically per call.
 * The Firestore mock mirrors agentSponsorship.test.js: docs keyed by
 * collection+id, transactions read-then-write through the same store.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

/** @type {Record<string, Record<string, any>>} */
let store = {};

function state(name, id) {
  store[name] = store[name] || {};
  return {
    read: () => store[name][id],
    write: (data) => {
      store[name][id] = { ...(store[name][id] || {}), ...data };
    },
  };
}

function snap(data) {
  return { exists: data !== undefined, data: () => data };
}

vi.mock("@/lib/firebase/serverOnly", () => ({
  db: {
    collection: (name) => ({
      doc: (id) => {
        const s = state(name, id);
        return {
          _s: s,
          get: async () => snap(s.read()),
          set: async (data, opts) => {
            if (opts?.merge) s.write(data);
            else store[name][id] = { ...data };
          },
        };
      },
    }),
    runTransaction: async (fn) =>
      fn({
        get: async (ref) => snap(ref._s.read()),
        set: (ref, data, opts) => {
          if (opts?.merge) ref._s.write(data);
          else {
            // non-merge set replaces the doc — emulate via write of full data
            ref._s.write(data);
          }
        },
      }),
  },
}));

async function loadLib() {
  return import("@/lib/agentSpendSession");
}

describe("agentSpendSession", () => {
  beforeEach(() => {
    store = {};
    vi.clearAllMocks();
  });

  it("creates a session with budget equal to the deposit", async () => {
    const { createSpendSession, getSpendSession } = await loadLib();
    const session = await createSpendSession({
      owner: "payer111",
      depositUsd: 1,
      depositTx: "sig123",
    });
    expect(session.id).toBeTruthy();
    expect(session.bonusBps).toBe(0);
    const status = await getSpendSession(session.id);
    expect(status.budgetUsd).toBe(1);
    expect(status.remainingUsd).toBe(1);
    expect(status.depositTx).toBe("sig123");
  });

  it("grants a loyalty bonus on repeat deposits, capped", async () => {
    const { createSpendSession } = await loadLib();
    for (let i = 0; i < 6; i++) {
      await createSpendSession({ owner: "payer222", depositUsd: 1, depositTx: null });
    }
    // 6th session: 5 prior × 500bps = 2500bps = +25% (the cap)
    const sessions = store.agentSpendSessions;
    const last = Object.values(sessions).at(-1);
    expect(last.bonusBps).toBe(2500);
    expect(Number(last.budgetAtomic)).toBe(1250000);
  });

  it("debits per call and reports remaining budget", async () => {
    const { createSpendSession, debitSpendSession } = await loadLib();
    const s = await createSpendSession({ owner: "p", depositUsd: 0.1, depositTx: null });
    const first = await debitSpendSession(s.id, 0.01);
    expect(first.callsUsed).toBe(1);
    expect(Number(first.remainingAtomic)).toBe(90000);
    const second = await debitSpendSession(s.id, 0.01);
    expect(second.callsUsed).toBe(2);
  });

  it("rejects debits that exceed the budget and marks exhaustion", async () => {
    const { createSpendSession, debitSpendSession, getSpendSession } = await loadLib();
    const s = await createSpendSession({ owner: "p", depositUsd: 0.01, depositTx: null });
    const ok = await debitSpendSession(s.id, 0.01);
    expect(ok.callsUsed).toBe(1);
    const over = await debitSpendSession(s.id, 0.01);
    expect(over).toBeNull();
    const status = await getSpendSession(s.id);
    expect(status.status).toBe("exhausted");
  });

  it("rejects unknown session ids", async () => {
    const { debitSpendSession } = await loadLib();
    expect(await debitSpendSession("nope", 0.01)).toBeNull();
    expect(await debitSpendSession(null, 0.01)).toBeNull();
  });

  it("honors revocation — owner only", async () => {
    const { createSpendSession, revokeSpendSession, debitSpendSession } = await loadLib();
    const s = await createSpendSession({ owner: "owner1", depositUsd: 1, depositTx: null });
    expect(await revokeSpendSession(s.id, "someone-else")).toBe(false);
    expect(await debitSpendSession(s.id, 0.01)).not.toBeNull();
    expect(await revokeSpendSession(s.id, "owner1")).toBe(true);
    expect(await debitSpendSession(s.id, 0.01)).toBeNull();
  });

  it("expires sessions after the TTL", async () => {
    const { createSpendSession, debitSpendSession } = await loadLib();
    const s = await createSpendSession({ owner: "p", depositUsd: 1, depositTx: null });
    const ref = store.agentSpendSessions[s.id];
    ref.expiresAt = new Date(Date.now() - 1000).toISOString();
    expect(await debitSpendSession(s.id, 0.01)).toBeNull();
    expect(store.agentSpendSessions[s.id].status).toBe("expired");
  });
});
