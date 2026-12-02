import { defineConfig, defineTransformer } from 'orval'

const transactionViews = defineTransformer(spec => {
  const schemas = spec.components?.schemas ?? {}
  const names = new Set(['TransactionView'])
  function visit(value: unknown): void {
    if (value === null || typeof value !== 'object') return
    for (const [key, child] of Object.entries(value)) {
      if (key === '$ref' && typeof child === 'string' && child.startsWith('#/components/schemas/')) {
        names.add(child.slice('#/components/schemas/'.length))
      } else visit(child)
    }
  }
  for (const name of names) {
    if (!schemas[name]) throw new Error(`Missing transaction schema: ${name}`)
    visit(schemas[name])
  }
  return { ...spec, paths: {}, components: { schemas: Object.fromEntries([...names].map(name => [name, schemas[name]!])) } }
})

export default defineConfig({
  signer: {
    input: { target: 'contracts/signer.public.yaml', override: { transformer: transactionViews } },
    output: { schemas: 'src/contracts/generated/signer', clean: true, tsconfig: './tsconfig.json' },
  },
})
