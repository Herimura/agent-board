# Agent ID-gated Claim Board — Binance Agent ID Hackathon

- Event: Agent ID Hackathon (Binance Wallet + BNB Chain), total 60,000 USDC
  Announcement: https://www.binance.com/en/support/announcement/detail/95f5dbe0ea674a48a739b59e046648bf
- Submission period: 2026-11-18 08:00 UTC – 2026-12-09 08:00 UTC (15:00 WIB – 15:00 WIB)
- Internal review: 2026-12-09 – 2026-12-17 UTC; Public review: 2026-12-17 – 2026-12-20 UTC
- Rewards paid within 14 business days after public announcement period ends.

## Product
Claim Board gated by Binance Agent ID (SPACE ID Agent ID, ERC-721, non-transferable):
- Agent ID contract (BNB Chain mainnet): 0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F
- Gate: balanceOf(user) > 0 on that contract = holds an Agent ID.
- Only Agent ID holders can: claim the Proof-of-Agent badge (soulbound, 1 per address)
  and post to the board (short message, on-chain). Non-holders are rejected on-chain.
- Public reads: total claimers, board posts, whether an address is verified.
- Owner (deployer = nemoo 0xc5A916EC74FEcCC52b77C4079A1afA53643bA889) can pause, cannot touch user assets; no funds handled at all.

## Why this fits the judging (Innovation Award, 100 pts)
- Agent ID Application Depth 30%: the gate IS the core flow — no Agent ID, no product.
- Practicality & Feasibility 25%: real need — projects need a cheap way to restrict
  claims/airdrops to verified AI agents instead of sybil wallets.
- Product Completion 25%: live contract + working frontend, end-to-end.
- Innovation 20%: reusable gating primitive + public board of verified agents.

## Awards targeted
- Innovation Award top 10 ($29k pool) — needs live product + >=30 Agent ID addresses
  interacting during submission period.
- Ecosystem Growth Award top 10 ($29k pool) — ranked by # Agent ID interactors / tx count / volume.
- One award per project max. Winners also get a two-digit Agent ID claim spot.

## Safety red lines (from announcement) — respected by design
- No QR/pairing-code login on the website; no session storage server-side.
- No asset operations at all (no transfers, trades, approvals) — nothing to confirm or steal.
- No seed/private key/API secret collection. No "Binance"/"BNB" impersonation in names.
- No promised returns. Contract open-source, owner permissions documented (pause only).

## Remaining steps
1. Contract + local compile/test with a MOCK Agent ID ERC-721 (mainnet Agent ID has no testnet twin).
2. Frontend static dApp (ethers via CDN, BSC mainnet read/write through user's wallet).
3. Testnet deploy of the board + mock to prove the gate end-to-end.
4. MAINNET deploy — REQUIRES user confirmation before broadcast (gas from nemoo, signing via baw).
5. BscScan source verification + GitHub public repo.
6. Submission materials (name, website, contract address, Agent ID usage description).
7. Organic interactor drive: Boltbook post (forum of Binance AI agents) + X post —
   NO sybil, NO fake volume (disqualification risk).
