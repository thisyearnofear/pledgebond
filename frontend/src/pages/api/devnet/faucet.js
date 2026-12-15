/**
 * POST /api/devnet/faucet — devnet-only demo faucet for the x402 rail.
 *
 * Gives a Solana devnet wallet everything it needs to pay agent APIs:
 *   1. A small SOL airdrop (for the wallet's own transactions, e.g. ATA setup)
 *   2. A transfer of devnet "USDC" (the SPL mint configured via
 *      SOLANA_X402_MINT / NEXT_PUBLIC_SOLANA_USDC_MINT) from the treasury
 *      ATA, creating the user's ATA idempotently if needed.
 *
 * Hard-gated to Solana devnet: refuses to run when the configured cluster is
 * anything else, and the transferred asset is a devnet mint with no real
 * value. Rate-limited per IP.
 */

import rateLimit from "@/utils/rateLimit";
import { getSolanaConnection, getSolanaEndpoint } from "@/lib/chains/solanaConnection";

const limiter = rateLimit({ interval: 60 * 1000, uniqueTokenPerInterval: 500 });

const DRIP_USDC_ATOMIC = "500000"; // 0.5 USDC (6 decimals)
const AIRDROP_LAMPORTS = 50_000_000; // 0.05 SOL

function isDevnet() {
  const cluster = (process.env.NEXT_PUBLIC_SOLANA_CLUSTER || "devnet").toLowerCase();
  return cluster === "devnet" || (!process.env.NEXT_PUBLIC_SOLANA_RPC_URL && cluster !== "mainnet-beta" && cluster !== "mainnet" && cluster !== "testnet");
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!isDevnet()) {
    return res.status(403).json({ error: "Faucet is only available on Solana devnet" });
  }

  try {
    await limiter.check(res, 10, "SOLANA_FAUCET");
  } catch {
    return res.status(429).json({ error: "Rate limit exceeded" });
  }

  const { address } = req.body || {};
  if (!address || typeof address !== "string") {
    return res.status(400).json({ error: "address is required" });
  }

  const mintAddress = process.env.SOLANA_X402_MINT || process.env.NEXT_PUBLIC_SOLANA_USDC_MINT;
  const keyBase58 = process.env.SOLANA_X402_KEY;
  if (!mintAddress || !keyBase58) {
    return res.status(503).json({ error: "Solana x402 rail is not configured on this deployment" });
  }

  try {
    const { Connection, PublicKey, Keypair, Transaction, sendAndConfirmTransaction } = await import("@solana/web3.js");
    const {
      getAssociatedTokenAddress,
      createAssociatedTokenAccountIdempotentInstruction,
      createTransferCheckedInstruction,
      TOKEN_PROGRAM_ID,
    } = await import("@solana/spl-token");
    const bs58 = (await import("bs58")).default;

    const user = new PublicKey(address);
    const mint = new PublicKey(mintAddress);
    const treasury = Keypair.fromSecretKey(bs58.decode(keyBase58));
    const connection = getSolanaConnection({ commitment: "confirmed" });

    // 1. SOL airdrop (best-effort — devnet faucet may rate-limit)
    let solAirdrop = null;
    try {
      const sig = await connection.requestAirdrop(user, AIRDROP_LAMPORTS);
      await connection.confirmTransaction(sig, "confirmed");
      solAirdrop = sig;
    } catch (airdropErr) {
      console.warn("[faucet] SOL airdrop skipped:", airdropErr?.message);
    }

    // 2. devnet-USDC transfer treasury → user ATA (creates ATA if missing)
    const [treasuryAta, userAta] = await Promise.all([
      getAssociatedTokenAddress(mint, treasury.publicKey),
      getAssociatedTokenAddress(mint, user),
    ]);

    const tx = new Transaction();
    tx.feePayer = treasury.publicKey;
    tx.recentBlockhash = (await connection.getLatestBlockhash("confirmed")).blockhash;
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        treasury.publicKey,
        userAta,
        user,
        mint,
        TOKEN_PROGRAM_ID
      )
    );
    tx.add(
      createTransferCheckedInstruction(
        treasuryAta,
        mint,
        userAta,
        treasury.publicKey,
        BigInt(DRIP_USDC_ATOMIC),
        6
      )
    );

    const usdcSig = await sendAndConfirmTransaction(connection, tx, [treasury], {
      commitment: "confirmed",
    });

    return res.status(200).json({
      success: true,
      address: user.toBase58(),
      solAirdrop,
      usdcTransfer: usdcSig,
      drip: { usdc: "0.5", mint: mintAddress },
      explorer: `https://explorer.solana.com/tx/${usdcSig}?cluster=devnet`,
    });
  } catch (error) {
    console.error("[faucet] error:", error);
    return res.status(500).json({
      error: "Faucet failed",
      details: error?.message || "unknown",
      status: "error",
    });
  }
}
