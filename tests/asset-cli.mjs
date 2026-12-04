import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
const fixtures = 'apps/game/public/fixtures'
const original = JSON.parse(await readFile(fixtures + '/manifest.json', 'utf8'))
const dir = await mkdtemp(path.join(tmpdir(), 'asset-validation-'))
try {
  for (const [label, mutate, diagnostic] of [
    ['valid', () => {}, null],
    ['missing licence', a => delete a.licence, /door licence/],
    ['invalid node', a => a.meshes[0].node = 'MESH_absent', /door@2 meshes.0.node: unresolved node MESH_absent/],
    ['absent collider', a => a.colliders = [], /door colliders/],
    ['missing collider mesh', a => { a.colliders[0].node = a.parts[0].collider = 'COL_absent' }, /door@2 colliders.0.node: unresolved node COL_absent/]
  ]) {
    const registry = structuredClone(original)
    mutate(registry[1])
    const filename = path.join(dir, 'manifest.json')
    await writeFile(filename, JSON.stringify(registry))
    const run = spawnSync(process.execPath, ['tools/assets/validate.mjs', filename, 'apps/game/public'], {encoding:'utf8'})
    console.log(label, 'exit', run.status, (run.stderr || run.stdout).trim())
    assert.equal(run.status, diagnostic ? 1 : 0)
    if (diagnostic) assert.match(run.stderr, diagnostic)
  }
} finally { await rm(dir, {recursive:true, force:true}) }
