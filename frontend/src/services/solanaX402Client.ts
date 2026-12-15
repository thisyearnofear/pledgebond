/**
 * x402 `exact` client for Solana — browser/wallet path.
 *
 * Implements the client side of the x402 v2 SVM flow used by
 * lib/x402/solanaX402.js:
 *   1. GET the resource; on 402 read the PAYMENT-REQUIRED header
 *      (base64 JSON PaymentRequired).
 *   2. Pick the `exact` + `solana:*` accept, build a versioned transaction
 *      with a single SPL TransferChecked into payTo's ATA. The feePayer is
 *      the facilitator's key (extra.feePayer) — its signature slot is left
 *      empty for the facilitator to complete at settle time.
 *   3. Sign with the connected wallet (partial sign — only the payer's own
 *      slot), serialize, base64 the PaymentPayload, retry with
 *      PAYMENT-SIGNATURE.
 *
 * Used by the /x402 demo page. Node-side callers (scripts, tests) should
 * prefer the official @x402/svm client instead.
 */

import {
  Connection,
  PublicKey,
  TransactionMessage,
  VersionedTransaction,
  ComputeBudgetProgram,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  getAssociatedTokenAddress,
  createTransferCheckedInstruction,
} from "@solana/spl-token";
import { getSolanaEndpoint } from "@/lib/chains/solanaConnection";

const MEMO_PROGRAM_ID = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
const USDC_DECIMALS = 6;

export interface X402WalletLike {
  publicKey: PublicKey | null;
  connected: boolean;
  signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>;
}

export interface SolanaX402Result {
  ok: boolean;
  status: number;
  data?: unknown;
  error?: string;
  /** base58 settlement signature from PAYMENT-RESPONSE, when present */
  settlementSignature?: string;
  paymentRequired?: unknown;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function decodePaymentRequired(headerValue: string): {
  x402Version?: number;
  accepts?: Array<Record<string, unknown>>;
  resource?: unknown;
} {
  return JSON.parse(new TextDecoder().decode(base64ToBytes(headerValue)));
}

function encodePaymentSignature(payload: unknown): string {
  return bytesToBase64(new TextEncoder().encode(JSON.stringify(payload)));
}

/**
 * Call `url`; if it answers 402 with a Solana x402 offer, build + sign the
 * payment transaction with `wallet` and retry once.
 */
export async function fetchWithSolanaX402(
  url: string,
  wallet: X402WalletLike,
  init?: RequestInit
): Promise<SolanaX402Result> {
  if (!wallet?.connected || !wallet.publicKey) {
    return { ok: false, status: 0, error: "Connect a Solana wallet first." };
  }

  const first = await fetch(url, init);
  if (first.status !== 402) {
    const data = await first.json().catch(() => null);
    return { ok: first.ok, status: first.status, data };
  }

  const requiredHeader = first.headers.get("payment-required");
  if (!requiredHeader) {
    const data = await first.json().catch(() => null);
    return {
      ok: false,
      status: 402,
      data,
      error: "402 without PAYMENT-REQUIRED header — this endpoint may only accept the Arc rail.",
    };
  }

  const paymentRequired = decodePaymentRequired(requiredHeader);
  const accept = (paymentRequired.accepts || []).find(
    (a) => a.scheme === "exact" && typeof a.network === "string" && a.network.startsWith("solana:")
  ) as
    | {
        scheme: string;
        network: string;
        asset: string;
        amount: string;
        payTo: string;
        maxTimeoutSeconds?: number;
        extra?: { feePayer?: string; recentBlockhash?: string; memo?: string };
      }
    | undefined;

  if (!accept) {
    return { ok: false, status: 402, paymentRequired, error: "No Solana exact payment option offered." };
  }

  const connection = new Connection(getSolanaEndpoint(), "confirmed");
  const mint = new PublicKey(accept.asset);
  const payTo = new PublicKey(accept.payTo);
  const owner = wallet.publicKey;

  const [sourceAta, destAta] = await Promise.all([
    getAssociatedTokenAddress(mint, owner),
    getAssociatedTokenAddress(mint, payTo),
  ]);

  const feePayer = new PublicKey(accept.extra?.feePayer || accept.payTo);
  const recentBlockhash =
    accept.extra?.recentBlockhash ||
    (await connection.getLatestBlockhash("confirmed")).blockhash;

  // The x402 SVM facilitator expects a fixed positional layout for v0
  // transactions: compute-unit-limit, compute-unit-price, then the
  // TransferChecked — optional instructions (e.g. memo) go after it.
  const instructions: TransactionInstruction[] = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: 120_000 }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 0 }),
  ];
  instructions.push(
    createTransferCheckedInstruction(
      sourceAta,
      mint,
      destAta,
      owner,
      BigInt(accept.amount),
      USDC_DECIMALS
    )
  );
  if (accept.extra?.memo) {
    instructions.push(
      new TransactionInstruction({
        programId: MEMO_PROGRAM_ID,
        keys: [],
        data: Buffer.from(new TextEncoder().encode(accept.extra.memo)),
      })
    );
  }

  const message = new TransactionMessage({
    payerKey: feePayer,
    recentBlockhash,
    instructions,
  }).compileToV0Message();

  const tx = new VersionedTransaction(message);
  const signed = await wallet.signTransaction(tx);

  const payload = {
    x402Version: 2,
    accepted: accept,
    payload: { transaction: bytesToBase64(signed.serialize()) },
  };

  const second = await fetch(url, {
    ...init,
    headers: {
      ...(init?.headers || {}),
      "payment-signature": encodePaymentSignature(payload),
    },
  });

  const data = await second.json().catch(() => null);
  const paymentResponseHeader = second.headers.get("payment-response");
  let settlementSignature: string | undefined;
  if (paymentResponseHeader) {
    try {
      const pr = JSON.parse(new TextDecoder().decode(base64ToBytes(paymentResponseHeader)));
      settlementSignature = pr?.transaction || pr?.settlementResponse?.transaction;
    } catch {
      /* non-fatal */
    }
  }

  return {
    ok: second.ok,
    status: second.status,
    data,
    paymentRequired,
    settlementSignature,
    error: second.ok ? undefined : `Request failed with status ${second.status}`,
  };
}
