/**
 * ProofRailRouteService tests — adapter boundary for ADA payout campaigns.
 * All chain reads are injected via `koiosPost`; no network.
 */

import { describe, expect, it } from "vitest";

import {
  buildSubjectId,
  createProofRailRoute,
  decodeEscrowSubject,
  getProofRailRouteStatus,
  isAttestationForSubject,
  isProofRailConfigured,
  type ProofRailStoredRoute,
} from "./ProofRailRouteService";
// @ts-expect-error plain JS module
import { isValidRecipientWallet, routeProviderForAsset, validateCampaignInput } from "../lib/payoutCampaigns";
// @ts-expect-error plain JS module
import { parseRecipients } from "../lib/payoutCampaignApi";

const SCRIPT = "addr_test1wryxpyy339aar3mkackl0klhva72j2tln4e85vqqeavk4agd2cc45";
const ATTESTOR_ADDR = "addr_test1vz8ugngjat33x2j6ymquuwcp0h22h47cv2kc8twpmdghsvsphgezu";
const ADA_ADDR = "addr_test1qz8ugngjat33x2j6ymquuwcp0h22h47cv2kc8twpmdghsvj444uhrqpwpjjq8rjj8ahcmndn6g9k2yfz9vwcflepyv5q3fkkxu";
const ADA_ADDR_2 = "addr_test1qr6hdvlj28lnsv35cm4k7rz4k0mz50p9q7wlnqgxp60dhx6enxutqwgvmufdxzedlgd99nztll8dvuvv6fazxg9f9dgs75trrh";

const hex = (s: string) =>
  Array.from(new TextEncoder().encode(s)).map((b) => b.toString(16).padStart(2, "0")).join("");

const keyCred = (h: string) => ({ constructor: 0, fields: [{ bytes: h }] });

const escrowDatum = (subject: string, deadline: number, fee?: { hash: string; bps: number }) => ({
  constructor: 0,
  fields: [
    keyCred("aaaa".repeat(7)),
    { bytes: "bbbb".repeat(7) },
    { bytes: hex(subject) },
    {
      list: [
        { constructor: 0, fields: [{ bytes: hex("approved") }, keyCred("cccc".repeat(7))] },
        { constructor: 0, fields: [{ bytes: hex("rejected") }, keyCred("aaaa".repeat(7))] },
      ],
    },
    { int: deadline },
    // v2 sixth field — Option<FeeConfig>; omitted for legacy v1 datums
    ...(fee === undefined
      ? []
      : [{ constructor: 0, fields: [{ constructor: 0, fields: [keyCred(fee.hash), { int: fee.bps }] }] }]),
  ],
});

const attestationDatum = (subject: string, outcome: string) => ({
  constructor: 0,
  fields: [{ bytes: hex(subject) }, { bytes: hex(outcome) }, { int: 0 }],
});

const liveUtxo = (subject: string, fee?: { hash: string; bps: number }) => ({
  payment_addr: { bech32: SCRIPT },
  tx_hash: "aa".repeat(32),
  tx_index: 0,
  value: "10000000",
  inline_datum: { value: escrowDatum(subject, Date.now() + 86_400_000, fee) },
});

const spendTx = (
  subject: string,
  kind: "settled" | "refunded",
  ts: number,
  fee?: { hash: string; bps: number }
) => ({
  tx_hash: `${kind}-${subject}`.padEnd(64, "0").slice(0, 64),
  tx_timestamp: ts,
  inputs: [
    { payment_addr: { bech32: "addr_test1payer" }, tx_hash: "ff".repeat(32), tx_index: 0 },
    ...(kind === "settled"
      ? [
          {
            payment_addr: { bech32: ATTESTOR_ADDR },
            tx_hash: "ab".repeat(32),
            tx_index: 0,
            inline_datum: { value: attestationDatum(subject, "approved") },
          },
        ]
      : []),
    {
      payment_addr: { bech32: SCRIPT },
      tx_hash: "ac".repeat(32),
      tx_index: 0,
      inline_datum: { value: escrowDatum(subject, ts - 3_600_000, fee) },
    },
  ],
});

const routeFor = (subjects: { wallet: string; amount: number; subjectId: string }[]): ProofRailStoredRoute => ({
  provider: "proofrail",
  integrationId: null,
  routeId: "pr_campaign1",
  routeType: subjects.length > 1 ? "escrow_batch" : "escrow_single",
  status: "submitted",
  createdAt: new Date().toISOString(),
  mock: false,
  scriptAddress: SCRIPT,
  consoleUrl: "https://proofrail.pages.dev/#ops",
  subjects,
});

const koios = (map: Record<string, unknown>) => async (endpoint: string) => {
  if (!(endpoint in map)) throw new Error(`unexpected endpoint ${endpoint}`);
  return map[endpoint];
};

describe("payoutCampaigns ADA validation", () => {
  const base = {
    title: "Hackathon winners",
    asset: "ADA",
    evidenceUrl: "https://example.com/results",
    businessPurpose: "prize payout for winners",
  };

  it("accepts Cardano enterprise and base addresses for ADA", () => {
    const r = validateCampaignInput({
      ...base,
      recipients: [
        { wallet: ADA_ADDR, amount: 10 }, // base (103 chars)
        { wallet: ADA_ADDR_2, amount: 5 }, // enterprise (58+)
      ],
    });
    expect(r.ok).toBe(true);
  });

  it("rejects non-Cardano wallets for ADA", () => {
    const r = validateCampaignInput({
      ...base,
      recipients: [{ wallet: "So1anaWalletAddress0123456789abcdef", amount: 1 }],
    });
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/Cardano/);
  });

  it("keeps USDC/SOL length-based validation unchanged", () => {
    const ok = validateCampaignInput({
      ...base,
      asset: "USDC",
      recipients: [{ wallet: "w".repeat(44), amount: 1 }],
    });
    expect(ok.ok).toBe(true);
    const bad = validateCampaignInput({
      ...base,
      asset: "SOL",
      recipients: [{ wallet: "short", amount: 1 }],
    });
    expect(bad.ok).toBe(false);
  });
});

describe("isValidRecipientWallet / parseRecipients(asset)", () => {
  it("accepts Cardano enterprise (58c) and base (103c) bech32 for ADA", () => {
    expect(isValidRecipientWallet(ADA_ADDR, "ADA")).toBe(true);
    expect(isValidRecipientWallet(ADA_ADDR_2, "ADA")).toBe(true);
    expect(isValidRecipientWallet("addr1" + "a".repeat(90), "ADA")).toBe(true); // mainnet
  });

  it("rejects non-Cardano wallets for ADA, keeps heuristic otherwise", () => {
    expect(isValidRecipientWallet("So1anaWallet0123456789abcdef0123456789", "ADA")).toBe(false);
    expect(isValidRecipientWallet("addr_test1 notanaddress", "ADA")).toBe(false);
    expect(isValidRecipientWallet("w".repeat(44), "USDC")).toBe(true);
    expect(isValidRecipientWallet("w".repeat(44), "ADA")).toBe(false);
    expect(isValidRecipientWallet("short", "SOL")).toBe(false);
  });

  it("parseRecipients validates wallets per asset", () => {
    const lines = `${ADA_ADDR}, 100, Milestone 1\n${ADA_ADDR_2}, 50`;
    const ada = parseRecipients(lines, "ADA");
    expect(ada.errors).toEqual([]);
    expect(ada.recipients).toHaveLength(2);
    expect(ada.recipients[0]).toMatchObject({ wallet: ADA_ADDR, amount: 100, note: "Milestone 1" });
    // same text is invalid under the default USDC heuristic (58c < 64? no —
    // ADA_ADDR is 103 chars > 64, so it must fail under USDC)
    const usdc = parseRecipients(lines);
    expect(usdc.recipients).toHaveLength(0);
    expect(usdc.errors).toHaveLength(2);
    // Solana-style lines still parse for USDC but not for ADA
    const sol = parseRecipients(`${"w".repeat(44)}, 1`, "USDC");
    expect(sol.recipients).toHaveLength(1);
    expect(parseRecipients(`${"w".repeat(44)}, 1`, "ADA").errors).toHaveLength(1);
  });
});

describe("routeProviderForAsset", () => {
  it("routes ADA to proofrail, USDC/SOL to multihopper", () => {
    expect(routeProviderForAsset("ADA")).toBe("proofrail");
    expect(routeProviderForAsset("USDC")).toBe("multihopper");
    expect(routeProviderForAsset("SOL")).toBe("multihopper");
  });
});

describe("ProofRailRouteService config + route creation", () => {
  it("is configured with default keyless Koios + v2 script address", () => {
    expect(isProofRailConfigured()).toBe(true);
  });

  it("builds deterministic readable subject ids", () => {
    expect(buildSubjectId("camp-XYZ_123", 0)).toBe("pb-camp-XYZ_123-r1");
    expect(buildSubjectId("camp-XYZ_123", 4)).toBe("pb-camp-XYZ_123-r5");
    expect(buildSubjectId("!!!", 0)).toBe("pb-campaign-r1");
  });

  it("creates a non-custodial escrow_batch route with subjects", async () => {
    const route = await createProofRailRoute({
      campaignId: "camp-ABC",
      asset: "ADA",
      recipients: [
        { wallet: ADA_ADDR, amount: 100 },
        { wallet: ADA_ADDR_2, amount: 50 },
      ],
      businessPurpose: "winners",
    });
    expect(route.provider).toBe("proofrail");
    expect(route.routeType).toBe("escrow_batch");
    expect(route.status).toBe("submitted");
    expect(route.scriptAddress).toBe(SCRIPT);
    expect(route.subjects.map((s) => s.subjectId)).toEqual(["pb-camp-ABC-r1", "pb-camp-ABC-r2"]);
    expect(route.subjects[0]).toMatchObject({ wallet: ADA_ADDR, amount: 100 });
    expect(route.consoleUrl).toContain("proofrail.pages.dev");
  });

  it("creates escrow_single for one recipient and rejects non-ADA", async () => {
    const route = await createProofRailRoute({
      campaignId: "c1",
      asset: "ADA",
      recipients: [{ wallet: ADA_ADDR, amount: 1 }],
      businessPurpose: "x",
    });
    expect(route.routeType).toBe("escrow_single");
    await expect(
      createProofRailRoute({
        campaignId: "c1",
        asset: "USDC",
        recipients: [{ wallet: ADA_ADDR, amount: 1 }],
        businessPurpose: "x",
      })
    ).rejects.toThrow(/ADA/);
  });
});

describe("decodeEscrowSubject / isAttestationForSubject", () => {
  it("decodes v1 (5-field) and v2 (6-field) escrow datums", () => {
    expect(decodeEscrowSubject(escrowDatum("pb-c1-r1", 123))).toEqual({
      subjectId: "pb-c1-r1",
      attestor: "bbbb".repeat(7),
    });
    expect(
      decodeEscrowSubject(escrowDatum("pb-c1-r1", 123, { hash: "fee9".repeat(7), bps: 100 }))
    ).toEqual({ subjectId: "pb-c1-r1", attestor: "bbbb".repeat(7) });
    expect(decodeEscrowSubject({ constructor: 1, fields: [] })).toBeNull();
    expect(decodeEscrowSubject({ constructor: 0, fields: [1, 2, 3] })).toBeNull();
  });

  it("matches attestation datums by subject only", () => {
    expect(isAttestationForSubject(attestationDatum("pb-c1-r1", "approved"), "pb-c1-r1")).toBe(true);
    expect(isAttestationForSubject(attestationDatum("pb-c1-r1", "rejected"), "pb-c1-r2")).toBe(false);
    expect(isAttestationForSubject(escrowDatum("pb-c1-r1", 1), "pb-c1-r1")).toBe(false);
  });
});

describe("getProofRailRouteStatus (injected koiosPost)", () => {
  const two = [
    { wallet: ADA_ADDR, amount: 100, subjectId: "pb-c1-r1" },
    { wallet: ADA_ADDR_2, amount: 50, subjectId: "pb-c1-r2" },
  ];

  it("all live vaults → submitted / all pending", async () => {
    const result = await getProofRailRouteStatus(
      routeFor(two),
      two,
      koios({
        "/address_utxos": [liveUtxo("pb-c1-r1", { hash: "fee9".repeat(7), bps: 100 }), liveUtxo("pb-c1-r2")],
        "/address_txs": [],
      })
    );
    expect(result.status).toBe("submitted");
    expect(result.transfers.every((t) => t.status === "pending")).toBe(true);
    expect(result.signatures).toEqual([]);
  });

  it("one settled + one live → settling with the settle tx hash", async () => {
    const result = await getProofRailRouteStatus(
      routeFor(two),
      two,
      koios({
        "/address_utxos": [liveUtxo("pb-c1-r2")],
        "/address_txs": [{ tx_hash: "settle-1" }],
        "/tx_info": [spendTx("pb-c1-r1", "settled", 1_700_000_000)],
      })
    );
    expect(result.status).toBe("settling");
    expect(result.transfers[0].status).toBe("settled");
    expect(result.transfers[0].signature).toBe("settled-pb-c1-r1".padEnd(64, "0").slice(0, 64));
    expect(result.transfers[1].status).toBe("pending");
  });

  it("all settled → settled", async () => {
    const result = await getProofRailRouteStatus(
      routeFor(two),
      two,
      koios({
        "/address_utxos": [],
        "/address_txs": [{ tx_hash: "s1" }, { tx_hash: "s2" }],
        "/tx_info": [
          spendTx("pb-c1-r1", "settled", 1_700_000_000),
          spendTx("pb-c1-r2", "settled", 1_700_000_100),
        ],
      })
    );
    expect(result.status).toBe("settled");
    expect(result.transfers.every((t) => t.status === "settled")).toBe(true);
    expect(result.signatures).toHaveLength(2);
  });

  it("refunded escrow → failed transfer + failed route", async () => {
    const result = await getProofRailRouteStatus(
      routeFor(two),
      two,
      koios({
        "/address_utxos": [liveUtxo("pb-c1-r2")],
        "/address_txs": [{ tx_hash: "r1" }],
        "/tx_info": [spendTx("pb-c1-r1", "refunded", 1_700_000_000)],
      })
    );
    expect(result.status).toBe("failed");
    expect(result.transfers[0].status).toBe("failed");
    expect(result.transfers[0].signature).toBe("refunded-pb-c1-r1".padEnd(64, "0").slice(0, 64));
  });

  it("fails closed on koios error and malformed payloads", async () => {
    await expect(
      getProofRailRouteStatus(routeFor(two), two, async () => {
        throw new Error("boom");
      })
    ).rejects.toThrow("boom");
    await expect(
      getProofRailRouteStatus(
        routeFor(two),
        two,
        koios({ "/address_utxos": { not: "array" }, "/address_txs": [] })
      )
    ).rejects.toThrow(/non-array/);
    await expect(
      getProofRailRouteStatus(
        routeFor(two),
        two,
        koios({ "/address_utxos": [], "/address_txs": [{ tx_hash: "x" }], "/tx_info": {} })
      )
    ).rejects.toThrow(/non-array/);
  });

  it("mock route settles deterministically after 30s", async () => {
    const route = { ...routeFor(two), mock: true, createdAt: new Date(Date.now() - 60_000).toISOString() };
    const result = await getProofRailRouteStatus(route, two);
    expect(result.status).toBe("settled");
    expect(result.signatures[0]).toMatch(/^pr_mock_/);
  });
});
