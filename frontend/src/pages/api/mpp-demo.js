/**
 * GET /api/mpp-demo — public MPP (Machine Payments Protocol) demo gate.
 *
 * No API key required: this endpoint exists so judges and agents can
 * experience the MPP payment page end-to-end in a browser.
 *
 *   unpaid browser  → 402 + pay-kit's interactive HTML payment page
 *                     (Wallet Standard "Continue with Solana")
 *   unpaid API      → 402 JSON challenge (WWW-Authenticate: Payment)
 *   paid            → 200 JSON resource + Payment-Receipt settlement header
 *
 * Price: $0.01 USDC (canonical devnet USDC — MPP settles named stablecoins).
 * Settlement is handled entirely by @solana/pay-kit: the operator signer
 * (SOLANA_X402_KEY) co-signs as fee payer, broadcasts, confirms.
 */

import { getPayKit, toWebRequest, sendPayKitResponse } from "@/lib/paykit";
import { usd } from "@solana/pay-kit";

const PRICE = usd("0.01");

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const pay = await getPayKit();
  if (!pay) {
    return res.status(503).json({
      error: "MPP rail not configured",
      message: "SOLANA_X402_KEY is not set on this deployment.",
      status: "unavailable",
    });
  }

  let result;
  try {
    result = await pay.requirePayment(toWebRequest(req), PRICE);
  } catch (err) {
    console.error("[mpp-demo] payment processing failed:", err);
    return res.status(503).json({
      error: "Payment verification unavailable",
      details: "The MPP rail could not verify this payment. No request was served.",
      status: "verification_unavailable",
    });
  }

  if (result.status === 200) {
    const payment = result.payment;
    for (const [k, v] of Object.entries(payment?.settlementHeaders || {})) {
      res.setHeader(k, v);
    }
    // A real (if small) PledgeBond resource: live devnet state + agent card.
    let slot = null;
    try {
      const rpc =
        process.env.SOLANA_X402_RPC_URL ||
        process.env.SOLANA_RPC_URL ||
        "https://api.devnet.solana.com";
      const r = await fetch(rpc, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "getSlot",
          params: [{ commitment: "confirmed" }],
        }),
      });
      const j = await r.json();
      slot = j?.result ?? null;
    } catch {
      /* non-fatal */
    }
    return res.status(200).json({
      success: true,
      resource: "pledgebond.agent.scout",
      paidWith: {
        protocol: payment?.protocol,
        scheme: payment?.scheme,
        payer: payment?.payer,
        transaction: payment?.transaction,
        amountUsd: 0.01,
      },
      data: {
        agent: {
          name: "pledgebond-scout.sol",
          humanName: "Scout Agent",
          description: "Scans projects and flags bridge-loan candidates",
        },
        solanaDevnet: { slot },
        note: "Paid via MPP charge/pull — settlement signature is in the Payment-Receipt header and paidWith.transaction.",
      },
      timestamp: new Date().toISOString(),
    });
  }

  if ("respond" in result) {
    return sendPayKitResponse(res, result.respond);
  }
  return sendPayKitResponse(res, result.response);
}
