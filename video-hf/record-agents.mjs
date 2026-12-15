// Records the REAL /agents flow with a mock Phantom wallet backed by a real
// devnet keypair. All signatures happen in Node via exposed functions; the
// page sees a normal injected provider, so every payment is genuine devnet.
import { chromium } from "playwright";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire("/Users/udingethe/Dev/products/pledgebond/frontend/package.json");
const web3 = require("@solana/web3.js");
const bs58 = require("bs58").default;
const nacl = require("/Users/udingethe/Dev/products/pledgebond/node_modules/.pnpm/tweetnacl@0.14.5/node_modules/tweetnacl");

const wallet = JSON.parse(fs.readFileSync("/tmp/pb-mock-wallet.json", "utf8"));
const kp = web3.Keypair.fromSecretKey(bs58.decode(wallet.secret));
const PUB = kp.publicKey.toBase58();
const PUB_BYTES = [...kp.publicKey.toBytes()];
const OUT = process.env.OUT_VIDEO || "/tmp/agents-flow.webm";
const BASE = process.env.BASE_URL || "http://localhost:3000";

const EXE = path.join(
  process.env.HOME,
  "Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"
);

const browser = await chromium.launch({
  executablePath: EXE,
  args: ["--force-device-scale-factor=1", "--hide-scrollbars", "--autoplay-policy=no-user-gesture-required"],
});
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
  recordVideo: { dir: "/tmp/pb-video", size: { width: 1920, height: 1080 } },
});
const page = await context.newPage();
page.on("console", (m) => {
  if (m.type() === "error") console.log("[console.error]", m.text().slice(0, 200));
});
page.on("pageerror", (e) => console.log("[pageerror]", String(e).slice(0, 300)));

// --- Node-side signing, exposed to the page ---
await page.exposeFunction("__pbSignTx", async (b64, kind) => {
  const raw = Buffer.from(b64, "base64");
  if (kind === "v") {
    const vtx = web3.VersionedTransaction.deserialize(raw);
    vtx.sign([kp]);
    return Buffer.from(vtx.serialize()).toString("base64");
  }
  const tx = web3.Transaction.from(raw);
  tx.partialSign(kp);
  return Buffer.from(tx.serialize({ verifySignatures: false })).toString("base64");
});
await page.exposeFunction("__pbSignMsg", async (b64) => {
  const msg = Buffer.from(b64, "base64");
  const sig = nacl.sign.detached(new Uint8Array(msg), kp.secretKey);
  return Buffer.from(sig).toString("base64");
});
await page.exposeFunction("__pbSignAndSend", async (b64) => {
  const conn = new web3.Connection("https://api.devnet.solana.com", "confirmed");
  const raw = Buffer.from(b64, "base64");
  // try legacy then versioned
  try {
    const tx = web3.Transaction.from(raw);
    tx.partialSign(kp);
    return await conn.sendRawTransaction(tx.serialize({ verifySignatures: false }), { skipPreflight: false });
  } catch {
    const vtx = web3.VersionedTransaction.deserialize(raw);
    const msg = web3.TransactionMessage.decompile(vtx.message);
    const keys = msg.accountKeys.map((k) => k.pubkey ?? k);
    const signed = web3.VersionedTransaction.deserialize(vtx.serialize());
    return await conn.sendRawTransaction(signed.serialize());
  }
});

// --- Mock Phantom injected provider ---
await page.addInitScript(
  ({ pub, bytes }) => {
    const b64encode = (u8) => {
      let s = "";
      const CH = 0x8000;
      for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode(...u8.subarray(i, i + CH));
      return btoa(s);
    };
    const b64decode = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
    const listeners = {};
    const emit = (ev, ...args) => (listeners[ev] || []).forEach((cb) => cb(...args));
    const pkObj = {
      toBytes: () => new Uint8Array(bytes),
      toBase58: () => pub,
      toString: () => pub,
    };
    const provider = {
      isPhantom: true,
      isConnected: false,
      publicKey: null,
      connect: async () => {
        provider.isConnected = true;
        provider.publicKey = pkObj;
        emit("connect", pkObj);
        return { publicKey: pkObj };
      },
      disconnect: async () => {
        provider.isConnected = false;
        provider.publicKey = null;
        emit("disconnect");
      },
      signTransaction: async (tx) => {
        const isVersioned = typeof tx.serializeMessage !== "function";
        const raw = isVersioned ? tx.serialize() : tx.serialize({ requireAllSignatures: false, verifySignatures: false });
        const signed = await window.__pbSignTx(b64encode(raw), isVersioned ? "v" : "l");
        const bytes = b64decode(signed);
        return isVersioned ? tx.constructor.deserialize(bytes) : tx.constructor.from(bytes);
      },
      signAllTransactions: async (txs) => Promise.all(txs.map((t) => provider.signTransaction(t))),
      signMessage: async (msg) => {
        const u8 = msg instanceof Uint8Array ? msg : new Uint8Array(msg);
        const sig = await window.__pbSignMsg(b64encode(u8));
        return { signature: b64decode(sig), publicKey: pkObj };
      },
      signAndSendTransaction: async (tx, opts = {}) => {
        const signed = await provider.signTransaction(tx);
        const raw = signed.serialize({ verifySignatures: false });
        const sig = await window.__pbSignAndSend(b64encode(raw));
        return { signature: b64decode(sig) };
      },
      on: (ev, cb) => (listeners[ev] = listeners[ev] || []).push(cb),
      off: (ev, cb) => {
        listeners[ev] = (listeners[ev] || []).filter((f) => f !== cb);
      },
      removeListener: (ev, cb) => provider.off(ev, cb),
    };
    window.solana = provider;
    window.phantom = { solana: provider };
    window.isPhantomInstalled = true;

    // fake cursor for the recording
    const cur = document.createElement("div");
    cur.id = "__pb-cursor";
    cur.style.cssText =
      "position:fixed;left:-100px;top:-100px;width:22px;height:22px;border-radius:50%;background:rgba(96,165,250,.9);border:2px solid #fff;box-shadow:0 0 12px rgba(96,165,250,.8);z-index:2147483647;pointer-events:none;transition:transform .08s;";
    const ring = document.createElement("div");
    ring.style.cssText =
      "position:fixed;left:-100px;top:-100px;width:38px;height:38px;border-radius:50%;border:2px solid rgba(96,165,250,.5);z-index:2147483646;pointer-events:none;transition:transform .15s;";
    const mount = () => {
      document.documentElement.appendChild(cur);
      document.documentElement.appendChild(ring);
      document.addEventListener("mousemove", (e) => {
        cur.style.transform = `translate(${e.clientX - 11}px,${e.clientY - 11}px)`;
        ring.style.transform = `translate(${e.clientX - 19}px,${e.clientY - 19}px)`;
      }, true);
    };
    if (document.documentElement) mount();
    else document.addEventListener("DOMContentLoaded", mount);
  },
  { pub: PUB, bytes: PUB_BYTES }
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function moveClick(sel, { delay = 700 } = {}) {
  const el = page.locator(sel).first();
  await el.scrollIntoViewIfNeeded().catch(() => {});
  const box = await el.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
    await sleep(250);
    await page.mouse.down();
    await sleep(90);
    await page.mouse.up();
  } else {
    await el.click();
  }
  await sleep(delay);
}
async function shot(name) {
  await page.screenshot({ path: `/tmp/shot-${name}.png` });
}

console.log("recording →", BASE);
await page.goto(`${BASE}/agents`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector("text=PledgeBond Agent API", { timeout: 30000 }).catch(() => {});
await sleep(3000);
await shot("01-loaded");

// Connect wallet (WalletMultiButton → modal → Phantom)
await moveClick("button:has-text('Select Wallet'), button.wallet-adapter-button, #wallet-multi-button button", { delay: 1200 });
await sleep(1500);
// If modal opened, click Phantom
const phantomOpt = page.locator("button:has-text('Phantom'), [role='dialog'] button:has-text('Phantom'), li:has-text('Phantom')").first();
if (await phantomOpt.count()) {
  await moveClick("button:has-text('Phantom'), [role='dialog'] button:has-text('Phantom'), li:has-text('Phantom')", { delay: 2500 });
} else {
  await sleep(2500);
}
await shot("02-connected");
console.log("connected?", await page.locator("text=81cS").count());

// Fund via faucet (already funded once, but show the click; second drip may 429 — page logs error, acceptable? better skip if balance shows)
const balText = await page.locator("text=/balance: /").count();
if (!balText) {
  await moveClick("button:has-text('Get devnet USDC')", { delay: 6000 });
} else {
  await sleep(1500);
}
await shot("03-funded");

// Fund spend session
await moveClick("button:has-text('Fund $')", { delay: 12000 });
await shot("04-session");
console.log("session active?", await page.locator("text=/budget \\$/").count());

// Load project for underwrite
await moveClick("button:has-text('Load project from leaderboard')", { delay: 4000 });
await shot("05-project");

// Agent calls — let each settle visibly. Underwrite is skipped: it has a
// sponsored first-call path that would bypass payment for the demo IP.
for (const [name, sel] of [
  ["scout", "button:has-text('Scout —')"],
  ["verify", "button:has-text('Verify —')"],
  ["scout2", "button:has-text('Scout —')"],
  ["verify2", "button:has-text('Verify —')"],
]) {
  await moveClick(sel, { delay: 9000 });
  await shot(`06-${name}`);
  console.log("called", name);
}

// Show log + session state, then revoke
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await sleep(2000);
await shot("07-log");
await moveClick("button:has-text('revoke')", { delay: 3000 });
await shot("08-revoked");

await sleep(1500);
await context.close();
await browser.close();
console.log("DONE", OUT);
