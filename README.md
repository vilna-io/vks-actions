# VKS Actions

TypeScript tools for validating, preparing and presenting blockchain actions on EVM, Bitcoin and Tron networks.

The library separates action parameters from network observations and presentation. It does not manage wallets, hold keys, sign transactions or broadcast them. Network access and credentials belong to the caller.

## Installation

```sh
npm install @vilna/vks-actions
```

The package provides ESM and TypeScript declarations. Node.js 24 or newer is supported. Browser applications need a bundler and standard Web APIs, including `AbortSignal`, `TextEncoder`, `structuredClone` and Web Crypto. There is no CommonJS build or root import; use the subpaths below.

## Quick start

Validate complete action parameters without making network requests:

```ts
import { parseActionParameters } from '@vilna/vks-actions/contracts'

const result = parseActionParameters({
  family: 'evm',
  action: {
    kind: 'transfer',
    to: '0x2222222222222222222222222222222222222222',
    amount: '10000000000000000',
    payment: {
      mode: 'self',
      nonce: '0',
      gas_limit: '21000',
      max_fee_per_gas: '2000000000',
      max_priority_fee_per_gas: '1000000000',
    },
  },
})

if (result.ok) {
  console.log(result.parameters)
} else {
  console.error(result.issues)
}
```

Amounts are decimal strings in base units. A successful parse checks structure, not balance, authorization or network acceptance.

## Modules

| Import | Purpose |
| --- | --- |
| `@vilna/vks-actions/contracts` | Action types, strict parsing, tolerant response reading and exact amount helpers |
| `@vilna/vks-actions/prepare/evm` | EVM preparation, inspection, revalidation and maximum transfer amounts |
| `@vilna/vks-actions/prepare/bitcoin` | Bitcoin input selection, fee calculation, inspection and preparation |
| `@vilna/vks-actions/prepare/tron` | Tron native, token, resource and contract-call preparation |
| `@vilna/vks-actions/display` | Structured presentation without rendering or network access |
| `@vilna/vks-actions/integrations/lifi` | LI.FI quote and transaction adaptation without swap execution |

See the [API guide](docs/api.md) for preparation, errors, trust boundaries and presentation rules. Exported TypeScript declarations describe the complete inputs and results.

## Development

Install [mise](https://mise.jdx.dev/), then run from this repository:

```sh
mise install --locked
mise run install
mise run check
```

`check` verifies generated contracts, checks types, runs tests and builds the package. Tests use local inputs and supplied read functions; no running services are required. CI runs source checks for code and configuration changes, not documentation-only changes.

Transaction-view types derive from the public [VKS OpenAPI contract](https://github.com/vilna-io/vks-openapi). `contracts/sources.json` records the exact upstream source and checksum. Normal generation reads the committed snapshot:

```sh
mise run generate
mise run verify
```

To update that source deliberately, update the manifest, run `npm run sync-contracts`, then regenerate and review the changes. Do not edit generated declarations or create a second wire schema.

## Releases

From a clean committed checkout, run `mise run release:qualify`. It checks and packs the library, installs the archive into an isolated consumer, checks exports and types, audits runtime dependencies, and dry-runs publication. It creates `release/*.tgz` and `release/candidate.json`, but publishes nothing. Remove the previous `release/` directory before qualifying another candidate.

The manual **Release npm package** workflow reads the committed package version. With publication enabled on `main`, it publishes the qualified archive through npm Trusted Publishing and creates its matching `vVERSION` tag. It does not rebuild the archive or deploy an application. Published versions and tags are immutable.

## Security and license

Preparation and presentation are not signing authorization or evidence of transaction execution. See the [security policy](SECURITY.md) to report a vulnerability privately.

Licensed under [Apache-2.0](LICENSE). Release changes are recorded in the [changelog](CHANGELOG.md).
