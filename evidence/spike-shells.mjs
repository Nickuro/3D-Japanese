import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, cp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

const root = process.cwd()
const tmp = await mkdtemp(path.join(tmpdir(), 'fnd-'))
const store = path.join(root, '.pnpm-store')
const apps = [['game', 3210, 'Physics compatibility spike'], ['editor', 3211, 'World editor'], ['admin', 3212, 'Content administration']]
const logs = []
const children = []
let browser
try {
  for (const item of ['package.json', 'pnpm-workspace.yaml', 'pnpm-lock.yaml', 'apps']) {
    await cp(path.join(root, item), path.join(tmp, item), {
      recursive: true,
      filter: p => !['node_modules', '.nuxt', '.output', '.data'].includes(path.basename(p))
    })
  }
  const install = spawn('pnpm install --frozen-lockfile --offline --store-dir "' + store + '"', {
    cwd: tmp, shell: true, stdio: 'inherit', windowsHide: true
  })
  await new Promise((resolve, reject) => {
    install.once('error', reject)
    install.once('close', code => code === 0 ? resolve() : reject(new Error('Install exited ' + code)))
  })
  browser = await chromium.launch({ channel: 'chrome' })
  for (const [name, port, expected] of apps) {
    const cwd = path.join(tmp, 'apps', name)
    const server = spawn(process.execPath, ['node_modules/nuxt/bin/nuxt.mjs', 'dev', '--no-fork', '--host', '127.0.0.1', '--port', String(port)], { cwd, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    children.push(server)
    server.stdout.pipe(process.stdout)
    server.stderr.pipe(process.stderr)
    const url = 'http://127.0.0.1:' + port
    const deadline = Date.now() + 100000
    let response
    while (Date.now() < deadline && server.exitCode === null) {
      try { response = await fetch(url); if (response.ok) break } catch {}
      await delay(300)
    }
    assert(response?.ok, 'failed to start ' + name)
    const page = await browser.newPage()
    await page.goto(url, { timeout: 90000 })
    await page.getByRole('heading', { name: expected, exact: true }).waitFor()
    logs.push({ app: name, status: response.status, heading: expected })
    await page.close()
    server.kill()
  }
  await writeFile('evidence/spike-shells.json', JSON.stringify({ frozenOfflineInstall: true, logs }, null, 2))
} finally {
  await browser?.close()
  for (const child of children) if (!child.killed) child.kill()
  // Only this run's newly allocated temporary workspace is removed.
  await rm(tmp, {recursive: true, force: true, maxRetries: 5, retryDelay: 300})
}
