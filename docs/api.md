# API guide

Use the [README](../README.md) for installation, module paths and development commands. The exported TypeScript declarations own the input and result shapes; this guide explains their semantics.

## Parameters and network observations

`parseActionParameters(value)` accepts complete known action parameters and rejects unknown fields recursively. It returns either `{ ok: true, parameters }` or `{ ok: false, issues }`. Accepted data is independently owned and recursively frozen. Parsing does not rewrite integer strings, byte strings or ordered inputs. Known payload data is bounded to 1 MiB.

`readActionParameters(value)` reads a known complete variant while tolerating additive response metadata; it returns that variant or `null`. Use strict parsing for new input and tolerant reading for responses deliberately.

`sameActionParameters(left, right)` compares recognized semantic fields. Decimal representations and EVM address/hex case can be equivalent; byte strings and array order remain significant. Omitted and zero Bitcoin transfer change are equivalent.

Complete parameters do not need preparation just to be accepted or displayed. `inspectEvmParameters`, `inspectBitcoinParameters` and `inspectTronParameters` can read current technical facts without replacing those parameters or restoring a user's earlier consent.

## Preparation and revalidation

Each family exports `prepareEvm`/`prepareBitcoin`/`prepareTron`, corresponding `check*Prepared`, `check*Sendable`, `inspect*Parameters` and `maximum*` operations. The caller supplies typed read dependencies, network configuration and clocks.

```ts
import { prepareEvm, type EvmPreparationDeps } from '@vilna/vks-actions/prepare/evm'
import { presentPrepared } from '@vilna/vks-actions/display'

export async function preview(deps: EvmPreparationDeps, signal: AbortSignal) {
  const prepared = await prepareEvm({
    chainGid: 'eip155:1',
    sourceAddress: '0x1111111111111111111111111111111111111111',
    action: {
      kind: 'transfer',
      to: '0x2222222222222222222222222222222222222222',
      amount: '10000000000000000',
      payment: { mode: 'self' },
    },
  }, deps, { signal })

  return presentPrepared(prepared, {
    chainGid: prepared.chainGid,
    sourceAddress: prepared.sourceAddress,
    assets: {},
  })
}
```

The dependency argument is intentionally supplied by the caller. Optional `create*Rpc(endpoint, readRpcText)` adapters use caller-provided transport; credentials and headers stay in closures. `sourceId` identifies a read configuration, not a credential or URL. Change it when that configuration changes. Bitcoin separates RPC and UTXO source identities; its UTXO reader must return a complete authorized snapshot.

I/O operations accept `{ signal?, isCurrent? }`. Stale work is an `AbortError`, not a financial refusal. Inputs are copied before the first await and results are frozen without freezing dependency-owned caches. There are no automatic retries, background reads, writes, signing or broadcasts.

Prepared results bind family, chain, source address and parameters to observed facts. Clocks record observation time, not an atomic snapshot or reservation. Only parameters are wire input; observations do not become trusted signing facts.

`check*Prepared` checks the baseline and economic assumptions before creating an operation. `check*Sendable` checks whether the unchanged parameters remain feasible before sending. Both return `Promise<void>`; neither reprices or refreshes the action. Their dependencies differ where a clock or source identity is unnecessary.

`maximum*` calculates a supported transfer amount without taking an amount as input. Results distinguish ready from unavailable. Unknown balances are omitted, never represented as zero. Bitcoin ready results retain selected outpoints; an EVM unavailable estimate can retain known principal funds without inventing an unknown fee asset identity.

## EVM

Transfer, token and contract-call actions explicitly choose self or sponsored payment. Omitted self-payment nonce, gas limit and paired fee caps may be derived; supplied values are checked and preserved. Gas recommendations use estimation headroom and a base-fee/tip calculation, not a promise of execution.

Manual gas still awaits estimation. It cannot bypass a revert or malformed estimate. Manual-gas eligibility is exposed only by `ActionPreparationError` with `code === 'source-unavailable'` and `details.stage === 'gas-estimate'`; exclude `malformed` and `revert` categories. Narrow the details union with `'stage' in error.details` rather than inspecting message text.

Sponsored delegation nonce and authorization are derived only when omitted. For sponsor envelopes, `sourceAddress` is the sponsor, `action.to` is the funded account, and the ingredient bytes are unchanged. Ingredient inspection checks EIP-712 and EIP-7702 bindings, not eventual acceptance by a node. Its `s < 2^255` authorization boundary is weaker than the low-S bound required for EIP-7702 execution.

Opaque `contract_call` actions preserve target, value and data without inferring token effects.

## Bitcoin

Explicit input selections retain their order and reject missing, duplicate or incompatible coins. Automatic transfer preparation selects largest inputs first, with a bounded input count and dust-aware change. `bitcoinFeeRate` represents fees as exact bigint fractions.

A complete `transaction` retains every input, sequence, output, version and lock time. Inspection does not run transfer coin selection again. Fee/size policy accounts for CompactSize lengths, script types and unspendable outputs; it uses a conservative transaction-size bound. It does not verify a signed Bitcoin result.

A recognized access error takes precedence over concurrent scope invalidation. Cancellation prevents stale successful or ordinary failed reads from publishing results, but does not hide a protected access denial.

## Tron

A supplied reference contains `ref_block_bytes`, `ref_block_hash`, `timestamp_unix_ms` and `expiration_unix_ms`. It cannot coexist with an expiry duration and is never silently refreshed. Duration is positive and bounded to 24 hours.

Native, resource and token actions have different readiness and fee rules. Revalidation refuses increased expense or reserve even if the balance could cover it; recovered resources are not a new fee cap. Token amounts remain decimal strings. The optional RPC adapter preserves the full int64 range for numeric `call_value` JSON tokens.

TRC20 preparation rejects an observed token shortfall before simulation with `prerequisite-failed` / `insufficient-funds`. An explicit ABI `false` means `prerequisite-failed` / `reverted`; malformed/nonboolean returns mean `source-unavailable` / `invalid-response`. Successful true or empty returns retain their documented execution interpretation, not proof of settlement.

Generic calls preserve target, value, data and an explicit fee cap. An omitted cap needs an estimate. An explicit cap can cover an unsupported/unavailable estimate without inventing energy observations. `tronAddressPayload` checks Base58Check and returns a 21-byte lowercase hex payload including its `41` prefix.

## Errors

`ActionPreparationError` exposes stable codes and a closed details union. Recognized dependency access errors and cancellation propagate unchanged. Upstream error messages, URLs and arbitrary dictionaries are not copied into ordinary preparation errors. EVM and Tron RPC adapters accept an optional `isAccessError` classifier for their transport.

Treat a structural refusal, unavailable source, stale operation and insufficient funds as distinct outcomes. Do not reinterpret a missing estimate as a successful simulation.

## Presentation

`presentParameters`, `presentPrepared` and `presentCoreView` return structured facts, groups and warnings; they do not render UI or perform network requests. The latter reads a transaction view, not cryptographic proof. Stages are `parameters`, `prepared` and `core-view`, never “verified”.

Presentation labels and warnings are translation keys in the `signing:` namespace. The caller provides translations and asset metadata. Unknown assets retain addresses and raw exact amounts rather than guessed symbols or decimals.

Render every ordered Bitcoin output and script, including null addresses, OP_RETURN and own-account outputs. An own-account output is not proven change. Generic calls show the full target, value and data without predicting token or bridge effects. Sponsor presentation describes funding, not the carried action's business meaning.

## LI.FI adaptation

`requestQuote`, `requestRoutes`, `readAllowance`, `prepareApproval` and `prepareSwap` adapt provider data using caller-supplied read ports, asset metadata and address validation. The adapter does not select routes, obtain consent, execute or track an exchange.

For Bitcoin PSBTs, inputs and every ordered output are authoritative. Provider `transactionRequest.to` must identify a retained output; `value` is request metadata, not the bridge output or total debit. Provider fee estimates do not replace actual outputs or declared-input fees.

Tron structured addresses follow `visible` and must agree with raw protobuf bytes. Unknown signing attachments and message execution are refused rather than discarded. `LifiAdapterError.code` distinguishes adapter failures; access and cancellation errors propagate. Quotes are not evidence of settlement, destination effects or total transaction exposure.
