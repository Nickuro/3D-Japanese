import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {assetRegistry} from '../../packages/schemas/src/assets.ts'
import {validateModel} from '../../packages/schemas/src/validate-model.ts'

const [registry = 'apps/game/public/fixtures/manifest.json', publicRoot = path.dirname(path.dirname(registry))] = process.argv.slice(2)
try {
  const records = JSON.parse(await readFile(registry, 'utf8'))
  const parsed = assetRegistry.safeParse(records)
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const [index, ...field] = issue.path
      const asset = records?.[index]
      console.error((asset?.id ?? registry) + ' ' + (field.join('.') || 'registry') + ': ' + issue.message)
    }
    process.exitCode = 1
  } else {
    for (const asset of parsed.data) {
      try {
        const bytes = await readFile(path.join(publicRoot, asset.model))
        await validateModel(asset, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
        console.log(asset.id + '@' + asset.version + ' verified')
      } catch (error) {
        console.error(asset.id + ' model: ' + error.message)
        process.exitCode = 1
      }
    }
  }
} catch (error) {
  console.error(registry + ': ' + error.message)
  process.exitCode = 1
}
