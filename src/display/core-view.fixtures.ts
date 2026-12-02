const address = '0x1111111111111111111111111111111111111111'
const recipient = '0x2222222222222222222222222222222222222222'
const selfPayment = { mode: 'self', nonce: '1', gas_limit: '21000', max_fee_per_gas: '2', max_priority_fee_per_gas: '1' }
const built = { type: 2, to: recipient, value: '1000', calldata: '0x', nonce: '1', gas_limit: '21000', max_fee_per_gas: '2', max_priority_fee_per_gas: '1', authorization_list: [] }
const authorization = { chain_id: '11155111', delegate: address, nonce: '1', y_parity: 0, r: '0x01', s: '0x02' }
const evm = {
  view: { kind: 'transfer', chain_id: '11155111', event: { to: recipient, value: '1000', token: address }, payment: selfPayment, built },
  view_sponsored: { kind: 'transfer', chain_id: '11155111', event: { to: recipient, value: '1000' }, payment: { mode: 'sponsored', sponsor: address, delegate_nonce: '2', authorization: null }, built: null },
  view_delegation: { kind: 'delegation', chain_id: '11155111', event: { account_nonce: '1' }, payment: null, built: null },
  view_envelope: { kind: 'sponsor_envelope', chain_id: '11155111', event: { to: recipient }, payment: selfPayment, built },
  view_sponsor_delegation: { kind: 'sponsor_delegation', chain_id: '11155111', event: { to: recipient, authorization }, payment: selfPayment, built: { ...built, type: 4, authorization_list: [authorization] } },
}
const tron = {
  family: 'tron', network: 'Tron (tron:3448148188)', timestamp_unix_ms: 1700000000000, expiration_unix_ms: 1700003600000,
  ref_block_bytes: '1234', ref_block_hash: '0123456789abcdef',
  action: { kind: 'transfer', to: 'recipient', amount: '1000', fee_limit: '0' },
}
const bitcoin = {
  family: 'bitcoin', network: 'Bitcoin (bip122:00000000da84f2bafbbc53dee25a72ae)',
  action: {
    kind: 'transfer', version: 2, lock_time: 0, fee: '100', vsize: 140,
    inputs: [{ txid: '11'.repeat(32), vout: 0, amount: '10000', script_pubkey: '0014' + '22'.repeat(20), sequence: 4294967293 }],
    outputs: [
      { address: 'recipient', amount: '8000', script_pubkey: '0014' + '33'.repeat(20) },
      { address: 'sender', amount: '1900', script_pubkey: '0014' + '22'.repeat(20) },
    ],
  },
}

// Tests intentionally mutate untrusted wire-shaped input, independently of generated types.
export function fixture(family: 'evm' | 'tron' | 'bitcoin', name: keyof typeof evm = 'view') {
  const view = family === 'evm' ? { family, action: evm[name] } : family === 'tron' ? tron : bitcoin
  return JSON.parse(JSON.stringify(view))
}
