/**
 * ProofRailRouteService — the single boundary between PledgeBond and ProofRail.
 *
 * ProofRail is the Cardano settlement rail used for `ADA` payout campaigns:
 * each recipient gets a deterministic `subject_id`; the sponsor (or the
 * campaign's attestor) locks an escrow vault per subject at the shared v2
 * script address, an attestation settles it on proof, and expiry refunds the
 * sponsor. PledgeBond never custodies ADA — the campaign record tracks the
 * route (subject IDs, script address, public Cardano tx hashes), nothing else.
 *
 * Behaviour rules (mirroring MultiHopperService):
 * - Fail closed: any Koios transport error or malformed response throws.
 * - Mock mode only when PROOFRAIL_MOCK=1|true — never inferred.
 * - Only store: provider, route id, deterministic subjects, script address,
 *   console URL, status, failure data.
 */

import type { RouteRecipient, RouteStatusResult, RouteTransfer } from "./MultiHopperService";

const KOIOS_URL = (process.env.PROOFRAIL_KOIOS_URL || "https://preprod.koios.rest/api/v1").replace(/\/$/, "");
const SCRIPT_ADDRESS = process.env.PROOFRAIL_SCRIPT_ADDRESS ?? "addr_test1wryxpyy339aar3mkackl0klhva72j2tln4e85vqqeavk4agd2cc45";
const CONSOLE_URL = (process.env.PROOFRAIL_CONSOLE_URL || "https://proofrail.pages.dev").replace(/\/$/, "");
const MOCK_FLAG = process.env.PROOFRAIL_MOCK === "1" || process.env.PROOFRAIL_MOCK === "true";

/** How long a mock route takes to "settle" — matches MultiHopperService. */
const MOCK_SETTLE_MS = 30_000;

export interface ProofRailSubjectEntry {
  wallet: string;
  amount: number;
  subjectId: string;
}

export interface ProofRailStoredRoute {
  provider: "proofrail";
  integrationId: string | null;
  routeId: string;
  routeType: "escrow_batch" | "escrow_single";
  status: "submitted" | "settling" | "settled" | "failed";
  createdAt: string;
  mock: boolean;
  scriptAddress: string;
  consoleUrl: string;
  subjects: ProofRailSubjectEntry[];
  failure?: string | null;
}

function isMock(): boolean {
  return MOCK_FLAG;
}

export function isProofRailConfigured(): boolean {
  if (isMock()) return true;
  // Keyless Koios + the v2 script address work out of the box; only an
  // explicit bad override unconfigures the rail.
  return /^addr(_test)?1[0-9a-z]{50,115}$/.test(SCRIPT_ADDRESS);
}

/** Deterministic, readable Cardano ByteArray subject id for recipient `index`. */
export function buildSubjectId(campaignId: string, index: number): string {
  const slug = campaignId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 12) || "campaign";
  return `pb-${slug}-r${index + 1}`;
}

/**
 * Create a non-custodial payout route: the campaign records the deterministic
 * subject ids each recipient's escrow vault will carry. Vaults are locked and
 * settled on-chain by the sponsor's own wallet — we only track the route.
 */
export async function createProofRailRoute(args: {
  campaignId: string;
  asset: string;
  recipients: RouteRecipient[];
  businessPurpose: string;
}): Promise<ProofRailStoredRoute> {
  const { campaignId, asset, recipients } = args;
  if (asset !== "ADA") {
    throw new Error(`ProofRail only routes ADA campaigns (got "${asset}")`);
  }
  if (!Array.isArray(recipients) || recipients.length === 0) {
    throw new Error("recipients must be a non-empty array");
  }
  const subjects: ProofRailSubjectEntry[] = recipients.map((r, i) => ({
    wallet: r.wallet,
    amount: r.amount,
    subjectId: buildSubjectId(campaignId, i),
  }));
  return {
    provider: "proofrail",
    integrationId: null,
    routeId: `pr_${campaignId}`,
    routeType: recipients.length > 1 ? "escrow_batch" : "escrow_single",
    status: "submitted",
    createdAt: new Date().toISOString(),
    mock: isMock(),
    scriptAddress: SCRIPT_ADDRESS,
    consoleUrl: `${CONSOLE_URL}/#ops`,
    subjects,
  };
}

// ---------------------------------------------------------------------------
// Koios datum decoding (EscrowDatum / AttestationDatum, v1 5-field + v2 6-field)
// ---------------------------------------------------------------------------

type AnyRecord = Record<string, unknown>;

const isRec = (v: unknown): v is AnyRecord => typeof v === "object" && v !== null && !Array.isArray(v);

const utf8 = (hex: string): string => {
  try {
    return new TextDecoder().decode(Uint8Array.from(hex.match(/../g)!.map((b) => parseInt(b, 16))));
  } catch {
    return "";
  }
};

/**
 * Decode an `EscrowDatum` inline-datum JSON value (Koios `inline_datum.value`).
 * Accepts v1 (5 fields) and v2 (6 fields — the 6th is `Option<FeeConfig>`,
 * ignored here). Returns null when the shape is not an escrow datum.
 */
export function decodeEscrowSubject(
  datumValue: unknown
): { subjectId: string; attestor: string } | null {
  if (!isRec(datumValue) || datumValue["constructor"] !== 0) return null;
  const f = Array.isArray(datumValue.fields) ? datumValue.fields : [];
  if (f.length !== 5 && f.length !== 6) return null;
  const attestor = isRec(f[1]) && typeof f[1].bytes === "string" ? f[1].bytes : null;
  const subject = isRec(f[2]) && typeof f[2].bytes === "string" ? utf8(f[2].bytes) : null;
  if (attestor === null || subject === null) return null;
  return { subjectId: subject, attestor };
}

/**
 * Whether `datumValue` is an `AttestationDatum` (constr 0,
 * [Bytes(subject_id), Bytes(outcome), Int(nonce)]) naming `subjectId`.
 */
export function isAttestationForSubject(datumValue: unknown, subjectId: string): boolean {
  if (!isRec(datumValue) || datumValue["constructor"] !== 0) return false;
  const f = Array.isArray(datumValue.fields) ? datumValue.fields : [];
  if (f.length !== 3) return false;
  const subject = f[0];
  return isRec(subject) && typeof subject.bytes === "string" && utf8(subject.bytes) === subjectId;
}

// ---------------------------------------------------------------------------
// Reconciliation
// ---------------------------------------------------------------------------

const inputAddress = (input: unknown): string | undefined => {
  if (!isRec(input)) return undefined;
  const addr = input.payment_addr;
  return isRec(addr) && typeof addr.bech32 === "string" ? addr.bech32 : undefined;
};

const inputDatum = (input: unknown): unknown => {
  if (!isRec(input)) return undefined;
  const d = input.inline_datum;
  return isRec(d) ? d.value : undefined;
};

async function koiosPost(endpoint: string, body: unknown): Promise<unknown> {
  const res = await fetch(`${KOIOS_URL}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Koios POST ${endpoint} failed (${res.status}): ${text.slice(0, 200)}`);
  }
  return res.json();
}

function mustArray(v: unknown, endpoint: string): unknown[] {
  if (!Array.isArray(v)) {
    throw new Error(`Koios ${endpoint} returned a non-array payload`);
  }
  return v;
}

/**
 * Reconcile a ProofRail route against Cardano preprod. Each subject's escrow
 * vault is either live at the script address (pending), or closed by a spend
 * tx (settled when the spend consumed a matching attestation, refunded
 * otherwise). Throws on any Koios failure — never silently reconciles.
 */
export async function getProofRailRouteStatus(
  route: ProofRailStoredRoute,
  recipients: RouteRecipient[],
  post: (endpoint: string, body: unknown) => Promise<unknown> = koiosPost
): Promise<RouteStatusResult> {
  if (route.mock || isMock()) {
    const elapsed = Date.now() - new Date(route.createdAt).getTime();
    const settled = elapsed >= MOCK_SETTLE_MS;
    const transfers: RouteTransfer[] = recipients.map((r) => ({
      wallet: r.wallet,
      amount: r.amount,
      status: settled ? "settled" : "pending",
      signature: settled ? `pr_mock_${route.routeId}_${r.wallet.slice(0, 8)}` : null,
    }));
    return {
      status: settled ? "settled" : "settling",
      transfers,
      signatures: transfers.map((t) => t.signature).filter((s): s is string => Boolean(s)),
    };
  }

  // Live vaults at the script address — subject ids still open.
  const liveUtxos = mustArray(
    await post("/address_utxos", { _addresses: [route.scriptAddress], _extended: true }),
    "/address_utxos"
  );
  const liveSubjects = new Set<string>();
  for (const utxo of liveUtxos) {
    const d = decodeEscrowSubject(inputDatum(utxo));
    if (d) liveSubjects.add(d.subjectId);
  }

  // Closed escrows — any tx spending an input at the script address.
  const history = mustArray(
    await post("/address_txs", { _addresses: [route.scriptAddress] }),
    "/address_txs"
  );
  const txHashes = history
    .map((t) => (isRec(t) && typeof t.tx_hash === "string" ? t.tx_hash : null))
    .filter((h): h is string => Boolean(h));

  // subjectId → { status, txHash }
  const closedBySubject = new Map<string, { status: "settled" | "refunded"; txHash: string }>();
  if (txHashes.length > 0) {
    const infos = mustArray(
      await post("/tx_info", { _tx_hashes: txHashes.slice(0, 40), _inputs: true, _scripts: true, _assets: false }),
      "/tx_info"
    );
    for (const tx of infos) {
      if (!isRec(tx)) continue;
      const inputs = Array.isArray(tx.inputs) ? tx.inputs : [];
      let escrowDatum: { subjectId: string; attestor: string } | null = null;
      for (const input of inputs) {
        if (inputAddress(input) !== route.scriptAddress) continue;
        const d = decodeEscrowSubject(inputDatum(input));
        if (d) {
          escrowDatum = d;
          break;
        }
      }
      if (!escrowDatum) continue;
      const txHash = typeof tx.tx_hash === "string" ? tx.tx_hash : "";
      // Settle iff the spend also consumed an attestation naming this subject.
      const settled = inputs.some(
        (input) =>
          inputAddress(input) !== route.scriptAddress &&
          isAttestationForSubject(inputDatum(input), escrowDatum!.subjectId)
      );
      closedBySubject.set(escrowDatum.subjectId, {
        status: settled ? "settled" : "refunded",
        txHash,
      });
    }
  }

  const transfers: RouteTransfer[] = route.subjects.map((s) => {
    if (liveSubjects.has(s.subjectId)) {
      return { wallet: s.wallet, amount: s.amount, status: "pending" as const, signature: null };
    }
    const closed = closedBySubject.get(s.subjectId);
    if (closed) {
      return {
        wallet: s.wallet,
        amount: s.amount,
        status: closed.status === "settled" ? ("settled" as const) : ("failed" as const),
        signature: closed.txHash || null,
      };
    }
    // Not yet locked on-chain.
    return { wallet: s.wallet, amount: s.amount, status: "pending" as const, signature: null };
  });

  const settledCount = transfers.filter((t) => t.status === "settled").length;
  const failedCount = transfers.filter((t) => t.status === "failed").length;
  const status: ProofRailStoredRoute["status"] =
    transfers.length > 0 && settledCount === transfers.length
      ? "settled"
      : failedCount > 0
        ? "failed"
        : settledCount > 0
          ? "settling"
          : "submitted";

  return {
    status,
    transfers,
    signatures: transfers.map((t) => t.signature).filter((s): s is string => Boolean(s)),
  };
}
