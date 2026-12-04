import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { afterAll, expect, test } from 'vitest'

const fixture = mkdtempSync(path.join(tmpdir(), 'boundary-check-'))
const checker = path.resolve('tools/boundaries.mjs')
for (const owner of ['schemas', 'world', 'physics', 'rendering', 'interaction', 'runtime']) {
  mkdirSync(path.join(fixture, 'packages', owner, 'src'), { recursive: true })
}
afterAll(() => rmSync(fixture, { recursive: true, force: true }))

function check(source: string) {
  writeFileSync(path.join(fixture, 'packages/schemas/src/example.ts'), source)
  return spawnSync(process.execPath, [checker], { encoding: 'utf8', cwd: fixture })
}

test('schema code may use framework names as ordinary data', () => {
  expect(check("labels.add('vue')").status).toBe(0)
})

test.each(["import 'vue'", "export * from '@room/runtime'", "void import('@babylonjs/core')", "require('nuxt')"])(
  'schema boundary rejects %s', source => {
    const result = check(source)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('example.ts imports')
  }
)
