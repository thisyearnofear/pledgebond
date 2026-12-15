import React, { useState, useEffect, useCallback } from "react";
import Head from "next/head";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Connection, PublicKey } from "@solana/web3.js";
import { getAssociatedTokenAddress, getAccount } from "@solana/spl-token";
import { fetchWithSolanaX402 } from "@/services/solanaX402Client";
import { getSolanaEndpoint } from "@/lib/chains/solanaConnection";
import SolanaWalletProvider from "@/providers/SolanaWalletProvider";

const SOLANA_CLUSTER = (process.env.NEXT_PUBLIC_SOLANA_CLUSTER || "devnet").toLowerCase();
const USDC_MINT = process.env.NEXT_PUBLIC_SOLANA_USDC_MINT || "";
const FAUCET_URL = "/api/devnet/faucet";
const MPP_DEMO_URL = "/api/mpp-demo";
const SESSION_PRICE_USDC = 0.5;
const SESSION_STORAGE_KEY = "pb-agent-session";
const RAIL_STORAGE_KEY = "pb-agent-rail";
const EXPLORER = "https://explorer.solana.com";

const explorerTx = (sig) =>
  sig ? `${EXPLORER}/tx/${sig}?cluster=${SOLANA_CLUSTER}` : null;

const RAILS = [
  {
    id: "session",
    name: "Spend session",
    badge: "recommended",
    blurb: "One on-chain deposit opens a capped, 7-day agent budget. Calls spend from the ledger — no signature per call.",
  },
  {
    id: "x402",
    name: "x402 per-call",
    badge: null,
    blurb: "Every call settles an SPL transfer before the agent responds. Stateless, pay-as-you-go.",
  },
  {
    id: "mpp",
    name: "MPP (HTTP auth)",
    badge: null,
    blurb: "Stripe×Tempo protocol via Solana Pay Kit — WWW-Authenticate challenge, Payment-Receipt on success. Settles canonical devnet USDC.",
  },
];

function X402Demo() {
  const { publicKey, connected, signTransaction } = useWallet();
  const [logs, setLogs] = useState([]);
  const [busy, setBusy] = useState(null);
  const [projectId, setProjectId] = useState("");
  const [rail, setRail] = useState("session");
  const [session, setSession] = useState(null);
  const [usdcBalance, setUsdcBalance] = useState(null);

  // Restore the last-used rail and spend session once the wallet connects.
  useEffect(() => {
    try {
      const savedRail = localStorage.getItem(RAIL_STORAGE_KEY);
      if (["session", "x402", "mpp"].includes(savedRail)) setRail(savedRail);
    } catch {
      /* ignore */
    }
  }, []);

  const log = (level, msg, data) => {
    setLogs((prev) => [{ ts: new Date().toLocaleTimeString(), level, msg, data }, ...prev].slice(0, 60));
  };

  const walletLike = { publicKey, connected, signTransaction };
  const owner = publicKey?.toBase58();

  const selectRail = (id) => {
    setRail(id);
    try {
      localStorage.setItem(RAIL_STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  };

  const refreshBalance = useCallback(async () => {
    if (!publicKey || !USDC_MINT) return;
    try {
      const conn = new Connection(getSolanaEndpoint(), "confirmed");
      const ata = await getAssociatedTokenAddress(
        new PublicKey(USDC_MINT),
        publicKey
      );
      const acc = await getAccount(conn, ata);
      setUsdcBalance(Number(acc.amount) / 1e6);
    } catch {
      setUsdcBalance(0);
    }
  }, [publicKey]);

  useEffect(() => {
    refreshBalance();
  }, [refreshBalance]);

  const fundWallet = async () => {
    if (!publicKey) return log("error", "Connect a wallet first");
    setBusy("faucet");
    try {
      const res = await fetch(FAUCET_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: publicKey.toBase58() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.details || `HTTP ${res.status}`);
      log("ok", "Faucet: devnet USDC + SOL sent", data);
      setTimeout(refreshBalance, 4000);
    } catch (e) {
      log("error", `Faucet failed: ${e.message}`);
    } finally {
      setBusy(null);
    }
  };

  const createSession = async () => {
    setBusy("session");
    try {
      const result = await fetchWithSolanaX402(
        `/api/agent/spend-session?usdc=${SESSION_PRICE_USDC}`,
        walletLike,
        { method: "POST" }
      );
      if (!result.ok || !result.data?.session) {
        log("error", `Session create failed (HTTP ${result.status})`, result.data || result.error);
        return;
      }
      const s = result.data.session;
      setSession({
        id: s.id,
        budgetUsd: s.budgetUsd,
        spentUsd: 0,
        remainingUsd: s.budgetUsd,
        callsUsed: 0,
        status: "active",
        bonusBps: s.bonusBps,
        expiresAt: s.expiresAt,
      });
      selectRail("session");
      try {
        localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({ id: s.id, owner: publicKey?.toBase58() })
        );
      } catch {
        /* storage unavailable — session just won't persist */
      }
      log("ok", "Spend session funded on-chain", {
        tx: s.depositTx,
        id: s.id,
        budgetUsd: s.budgetUsd,
        bonusBps: s.bonusBps,
        depositTx: s.depositTx,
      });
      setTimeout(refreshBalance, 4000);
    } catch (e) {
      log("error", `Session create error: ${e.message}`);
    } finally {
      setBusy(null);
    }
  };

  const refreshSession = useCallback(async (id) => {
    if (!id) return;
    try {
      const res = await fetch(`/api/agent/spend-session?id=${id}`);
      const data = await res.json();
      if (data?.session) setSession(data.session);
    } catch {
      /* non-fatal */
    }
  }, []);

  const refreshSessionForCurrent = () => refreshSession(session?.id);

  // Keep balance + session fresh while the page is open.
  useEffect(() => {
    if (!connected) return;
    const t = setInterval(() => {
      refreshBalance();
      if (session?.status === "active") refreshSession(session.id);
    }, 15000);
    return () => clearInterval(t);
  }, [connected, session?.id, session?.status, refreshBalance, refreshSession]);

  // Restore a persisted spend session when the owning wallet connects.
  useEffect(() => {
    if (!publicKey) return;
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved?.owner === publicKey.toBase58() && saved?.id) {
        refreshSession(saved.id);
      }
    } catch {
      /* corrupt entry — ignore */
    }
  }, [publicKey, refreshSession]);

  const revokeSession = async () => {
    if (!session?.id || !owner) return;
    setBusy("revoke");
    try {
      const res = await fetch(
        `/api/agent/spend-session?id=${session.id}&owner=${owner}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setSession((s) => ({ ...s, status: "revoked" }));
      selectRail("x402");
      try {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        /* ignore */
      }
      log("ok", "Spend session revoked", { id: session.id });
    } catch (e) {
      log("error", `Revoke failed: ${e.message}`);
    } finally {
      setBusy(null);
    }
  };

  const callAgent = async (name, path) => {
    setBusy(name);
    const url = `/api/agent/${path}`;
    const useSessionRail = rail === "session" && session?.status === "active";
    log(
      "info",
      `→ ${name}: GET ${url} via ${rail === "session" ? (useSessionRail ? "spend session" : "x402 (no active session)") : "x402 per-call"}`
    );
    try {
      const headers = useSessionRail ? { "x-agent-session": session.id } : undefined;
      const result = await fetchWithSolanaX402(url, walletLike, { headers });
      if (result.status === 402 && result.paymentRequired) {
        log("warn", "402 — payment required", {
          accepts: result.paymentRequired.accepts?.map((a) => ({
            scheme: a.scheme, network: a.network, amount: a.amount, asset: a.asset, payTo: a.payTo,
          })),
        });
      }
      if (!result.ok) {
        log("error", `${name} failed (HTTP ${result.status})`, result.data || result.error);
      } else {
        const txSig = result.settlementSignature || result.data?.agentInfo?.txHash || null;
        log("ok", `${name} succeeded via ${rail}`, {
          tx: txSig,
          settlementSignature: result.settlementSignature,
          agentInfo: result.data?.agentInfo,
          status: result.data?.status,
        });
        if (useSessionRail) refreshSessionForCurrent();
        setTimeout(refreshBalance, 4000);
      }
    } catch (e) {
      log("error", `${name} error: ${e.message}`);
    } finally {
      setBusy(null);
    }
  };

  const pickProject = async () => {
    try {
      const res = await fetch("/api/hackathons/leaderboard");
      const data = await res.json();
      const projects = data?.projects || data?.hackathons?.[0]?.projects || [];
      const first = Array.isArray(projects) ? projects[0] : null;
      const id = first?.slug || first?.id;
      if (id) {
        setProjectId(id);
        log("info", `Loaded project id from leaderboard: ${id}`);
      } else {
        log("warn", "Could not find a project id on the leaderboard — enter one manually");
      }
    } catch (e) {
      log("error", `Leaderboard fetch failed: ${e.message}`);
    }
  };

  const sessionActive = session?.status === "active";

  return (
    <div className="max-w-3xl mx-auto py-8 space-y-6">
      <Head>
        <title>PledgeBond Agent API — paid AI agents on Solana</title>
        <meta
          name="description"
          content="PledgeBond's Scout, Verifier and Underwriter agents are publicly callable and paid per call in USDC on Solana — via x402, delegated spend sessions, or MPP."
        />
      </Head>

      <div className="rounded-2xl border border-border-primary bg-surface-primary p-6 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">PledgeBond Agent API</h1>
          <p className="text-sm text-text-secondary mt-1">
            The same Scout, Verifier and Underwriter agents that power PledgeBond&apos;s
            Back dashboard are publicly callable and charge per call. Pay on Solana{" "}
            {SOLANA_CLUSTER} three ways — a <strong>delegated spend session</strong>,{" "}
            <strong>x402</strong> per-call settlement, or <strong>MPP</strong> HTTP-auth
            payments — all settling in USDC, all self-facilitated.
          </p>
          <p className="text-xs text-text-tertiary">
            Prefer the in-product experience? The same agents run inside{" "}
            <a href="/back?tab=agents" className="text-blue-400 hover:underline">Back → Agents</a>{" "}
            for logged-in users; this page is the public, pay-per-call API surface.
          </p>
        </div>

        {/* Step 1 — connect & fund */}
        <div className="rounded-xl border border-border-secondary bg-surface-secondary p-4 space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">1</span>
            <h2 className="text-sm font-semibold text-text-primary">Connect &amp; fund a devnet wallet</h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <WalletMultiButton />
            <button
              onClick={fundWallet}
              disabled={!connected || busy !== null}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm font-medium"
            >
              {busy === "faucet" ? "Funding…" : "Get devnet USDC + SOL"}
            </button>
            {connected && usdcBalance !== null && (
              <span className="text-xs text-text-secondary">
                balance: <span className="font-mono text-text-primary">{usdcBalance.toFixed(4)} USDC</span>
              </span>
            )}
            {publicKey && (
              <span className="text-xs text-text-tertiary font-mono">
                {publicKey.toBase58().slice(0, 4)}…{publicKey.toBase58().slice(-4)}
              </span>
            )}
          </div>
          <p className="text-xs text-text-tertiary">
            RPC: {getSolanaEndpoint()} · cluster: {SOLANA_CLUSTER} · the faucet drips our devnet USDC
            mint — SOL airdrop is best-effort (public devnet faucet is closed; the facilitator sponsors
            fees anyway, so payers never need SOL).
          </p>
        </div>

        {/* Step 2 — choose a rail */}
        <div className="rounded-xl border border-border-secondary bg-surface-secondary p-4 space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">2</span>
            <h2 className="text-sm font-semibold text-text-primary">Choose how agents pay</h2>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {RAILS.map((r) => {
              const selected = rail === r.id;
              const disabled = r.id === "session" && !connected;
              return (
                <button
                  key={r.id}
                  onClick={() => selectRail(r.id)}
                  disabled={disabled}
                  className={`text-left rounded-lg border p-3 transition-colors ${
                    selected
                      ? "border-blue-500 bg-blue-500/10"
                      : "border-border-primary bg-surface-primary hover:bg-surface-hover"
                  } ${disabled ? "opacity-50" : ""}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-3 w-3 rounded-full border-2 ${
                        selected ? "border-blue-500 bg-blue-500" : "border-text-tertiary"
                      }`}
                    />
                    <span className="text-sm font-medium text-text-primary">{r.name}</span>
                    {r.badge && (
                      <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">
                        {r.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-tertiary mt-1.5 leading-relaxed">{r.blurb}</p>
                </button>
              );
            })}
          </div>

          {rail === "session" && (
            <div className="rounded-lg border border-purple-500/30 bg-purple-500/5 p-3 text-xs space-y-2">
              {!sessionActive ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-text-secondary flex-1 min-w-[200px]">
                    Deposit ${SESSION_PRICE_USDC} USDC once (one x402 payment) to open a capped agent
                    budget{session?.bonusBps ? ` — your loyalty bonus is +${session.bonusBps / 100}%` : ""}.
                  </p>
                  <button
                    onClick={createSession}
                    disabled={!connected || busy !== null}
                    className="px-4 py-2 rounded-lg bg-purple-700 hover:bg-purple-600 disabled:opacity-40 text-white text-sm font-medium"
                  >
                    {busy === "session" ? "Funding session…" : `Fund $${SESSION_PRICE_USDC} session`}
                  </button>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-text-primary font-mono">
                      {session.id.slice(0, 8)}… · {session.status}
                    </span>
                    <button onClick={refreshSessionForCurrent} className="text-blue-400 hover:underline">
                      refresh
                    </button>
                    <button
                      onClick={revokeSession}
                      disabled={busy !== null}
                      className="text-red-400 hover:underline disabled:opacity-40"
                    >
                      {busy === "revoke" ? "revoking…" : "revoke"}
                    </button>
                  </div>
                  <div className="text-text-secondary">
                    budget ${session.budgetUsd?.toFixed(4)} · spent $
                    {session.spentUsd?.toFixed(4)} · remaining $
                    {session.remainingUsd?.toFixed(4)} · {session.callsUsed} calls
                    {session.bonusBps ? ` · +${session.bonusBps / 100}% loyalty bonus` : ""}
                    {session.expiresAt
                      ? ` · expires ${new Date(session.expiresAt).toLocaleDateString()}`
                      : ""}
                  </div>
                </div>
              )}
            </div>
          )}

          {rail === "mpp" && (
            <div className="rounded-lg border border-border-primary bg-surface-primary p-3 text-xs space-y-2">
              <p className="text-text-secondary">
                MPP uses HTTP auth semantics: the server answers{" "}
                <code className="text-text-primary">402 + WWW-Authenticate: Payment</code>, the client
                returns an <code className="text-text-primary">Authorization: Payment</code> credential,
                and settlement returns a <code className="text-text-primary">Payment-Receipt</code>.
                This demo settles <strong>canonical devnet USDC</strong> (not our demo mint) via Solana
                Pay Kit — open the payment page to try the browser flow.
              </p>
              <a
                href={MPP_DEMO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-block px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium"
              >
                Open MPP payment page ↗
              </a>
            </div>
          )}
        </div>

        {/* Step 3 — call agents */}
        <div className="rounded-xl border border-border-secondary bg-surface-secondary p-4 space-y-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">3</span>
            <h2 className="text-sm font-semibold text-text-primary">Call a paid agent</h2>
          </div>
          <p className="text-xs text-text-secondary">
            {rail === "session"
              ? sessionActive
                ? "Calls debit your spend-session ledger — no wallet signature."
                : "No active session — calls will fall back to per-call x402 payment."
              : rail === "mpp"
                ? "MPP payments happen on the dedicated demo page (browser wallet flow)."
                : "Each call returns 402 + PAYMENT-REQUIRED; the wallet signs a partial transaction and the facilitator settles on-chain before the agent responds."}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => callAgent("scout", "scout?fresh=1")}
              disabled={!connected || busy !== null || rail === "mpp"}
              className="px-4 py-2 rounded-lg bg-surface-tertiary hover:bg-surface-hover border border-border-primary text-sm disabled:opacity-40"
            >
              Scout — 0.01 USDC
            </button>
            <button
              onClick={() => callAgent("verify", `verify?prId=demo-${Date.now()}&fresh=1`)}
              disabled={!connected || busy !== null || rail === "mpp"}
              className="px-4 py-2 rounded-lg bg-surface-tertiary hover:bg-surface-hover border border-border-primary text-sm disabled:opacity-40"
            >
              Verify — 0.01 USDC
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={pickProject}
              className="px-3 py-1.5 rounded-lg border border-border-primary text-xs text-text-secondary hover:bg-surface-hover"
            >
              Load project from leaderboard
            </button>
            <input
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              placeholder="projectId"
              className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-border-primary bg-surface-primary text-sm text-text-primary"
            />
            <button
              onClick={() => callAgent("underwrite", `underwrite?projectId=${encodeURIComponent(projectId)}&fresh=1`)}
              disabled={!connected || busy !== null || rail === "mpp" || !projectId}
              className="px-4 py-1.5 rounded-lg bg-surface-tertiary hover:bg-surface-hover border border-border-primary text-sm disabled:opacity-40"
            >
              Underwrite — 0.05 USDC
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border-primary bg-surface-primary p-6">
        <h2 className="text-lg font-semibold text-text-primary mb-3">Transaction log</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-text-tertiary">No calls yet.</p>
        ) : (
          <ul className="space-y-2 font-mono text-xs">
            {logs.map((l, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-text-tertiary shrink-0">{l.ts}</span>
                <span
                  className={
                    l.level === "ok" ? "text-green-500" : l.level === "error" ? "text-red-400" : l.level === "warn" ? "text-yellow-500" : "text-blue-400"
                  }
                >
                  [{l.level}]
                </span>
                <span className="text-text-primary break-all">
                  {l.msg}
                  {l.data ? ` — ${JSON.stringify(l.data).slice(0, 300)}` : ""}
                </span>
                {l.data?.tx && explorerTx(l.data.tx) && (
                  <a
                    href={explorerTx(l.data.tx)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 hover:underline shrink-0"
                    title={l.data.tx}
                  >
                    tx ↗
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function X402Page() {
  return (
    <SolanaWalletProvider>
      <X402Demo />
    </SolanaWalletProvider>
  );
}
