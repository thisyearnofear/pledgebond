/**
 * Bootstrap the Solana x402 rail on devnet.
 *
 * Creates (or reuses) the server keypair that acts as x402 facilitator
 * fee-payer + payment recipient, airdrops it devnet SOL, creates a devnet
 * SPL "USDC" mint (6 decimals), and mints a starter supply to the treasury
 * ATA that funds the /api/devnet/faucet drips.
 *
 * Run from frontend/:  node scripts/setup-solana-x402-devnet.mjs
 *
 * Reads/writes .env.local keys:
 *   SOLANA_X402_KEY   — generated once, persisted here (devnet-only key)
 *   NEXT_PUBLIC_SOLANA_USDC_MINT — set after first run if not present
 *
 * Safe to re-run: existing key/mint are reused.
 */

import { config } from "dotenv";
import { resolve } from "path";
import {
  Connection,
  Keypair,
  PublicKey,
  clusterApiUrl,
} from "@solana/web3.js";
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  getAccount,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import bs58 from "bs58";
import { writeFileSync, readFileSync, existsSync } from "fs";

config({ path: resolve(import.meta.dirname, "../.env.local") });

const ENV_PATH = resolve(import.meta.dirname, "../.env.local");
const RPC = process.env.SOLANA_X402_RPC_URL || process.env.SOLANA_RPC_URL || clusterApiUrl("devnet");
const connection = new Connection(RPC, "confirmed");

const MINT_SUPPLY = 1_000_000n * 10n ** 6n; // 1M devnet-USDC (6 decimals)

function upsertEnv(key, value) {
  let text = existsSync(ENV_PATH) ? readFileSync(ENV_PATH, "utf8") : "";
  const re = new RegExp(`^${key}=.*$`, "m");
  if (re.test(text)) {
    text = text.replace(re, `${key}=${value}`);
  } else {
    text += `${text.endsWith("\n") || text === "" ? "" : "\n"}${key}=${value}\n`;
  }
  writeFileSync(ENV_PATH, text);
  process.env[key] = value;
}

// 1. Server keypair (fee payer + treasury)
let serverKey;
if (process.env.SOLANA_X402_KEY) {
  serverKey = Keypair.fromSecretKey(bs58.decode(process.env.SOLANA_X402_KEY));
  console.log("Reusing SOLANA_X402_KEY:", serverKey.publicKey.toBase58());
} else {
  serverKey = Keypair.generate();
  upsertEnv("SOLANA_X402_KEY", bs58.encode(serverKey.secretKey));
  console.log("Generated SOLANA_X402_KEY:", serverKey.publicKey.toBase58());
}

// 2. Fund it with devnet SOL
const balance = await connection.getBalance(serverKey.publicKey);
if (balance < 0.5 * 1e9) {
  console.log("Airdropping 1 SOL to server key…");
  const sig = await connection.requestAirdrop(serverKey.publicKey, 1_000_000_000);
  await connection.confirmTransaction(sig, "confirmed");
} else {
  console.log("Server key already funded:", balance / 1e9, "SOL");
}

// 3. Mint (reuses NEXT_PUBLIC_SOLANA_USDC_MINT if set)
let mintAddress = process.env.SOLANA_X402_MINT || process.env.NEXT_PUBLIC_SOLANA_USDC_MINT || null;
let mint;
if (mintAddress) {
  mint = new PublicKey(mintAddress);
  console.log("Reusing mint:", mintAddress);
} else {
  mint = await createMint(
    connection,
    serverKey,
    serverKey.publicKey, // mint authority
    null,                // freeze authority
    6,                   // decimals — USDC-style
    undefined,
    undefined,
    TOKEN_PROGRAM_ID
  );
  mintAddress = mint.toBase58();
  upsertEnv("NEXT_PUBLIC_SOLANA_USDC_MINT", mintAddress);
  upsertEnv("SOLANA_X402_MINT", mintAddress);
  console.log("Created devnet USDC mint:", mintAddress);
}

// 4. Treasury ATA + starter supply (idempotent — only mint if empty-ish)
const treasuryAta = await getOrCreateAssociatedTokenAccount(
  connection,
  serverKey,
  mint,
  serverKey.publicKey
);
const acct = await getAccount(connection, treasuryAta.address);
if (acct.amount < MINT_SUPPLY / 10n) {
  await mintTo(
    connection,
    serverKey,
    mint,
    treasuryAta.address,
    serverKey,
    MINT_SUPPLY
  );
  console.log("Minted 1,000,000 devnet-USDC to treasury ATA:", treasuryAta.address.toBase58());
} else {
  console.log("Treasury ATA already funded:", acct.amount.toString(), "atomic units");
}

console.log("\nDone. .env.local now has:");
console.log("  SOLANA_X402_KEY=<server secret — keep private, devnet only>");
console.log("  NEXT_PUBLIC_SOLANA_USDC_MINT=" + mintAddress);
console.log("  SOLANA_X402_MINT=" + mintAddress);
console.log("\nTreasury (payTo / feePayer):", serverKey.publicKey.toBase58());
console.log("Explorer: https://explorer.solana.com/address/" + mintAddress + "?cluster=devnet");
