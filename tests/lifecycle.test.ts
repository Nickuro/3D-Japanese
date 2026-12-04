import { expect, it, vi } from 'vitest'
import { GameRuntime } from '../packages/runtime/src/lifecycle'
import type { WorldManifest } from '../packages/schemas/src/world'
const canvas = {} as HTMLCanvasElement
const manifest: WorldManifest = { schemaVersion:1,id:'empty',version:1,name:'Empty',description:'',spawn:{position:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1]}, bounds:{minimum:[-1,-1,-1],maximum:[1,1,1]},environment:{gravity:[0,-9.81,0],lightingProfile:'day'},dependencies:[],entities:[],supportedLanguages:[] }
it('coalesces initialization and recovers from a failed load', async () => {
  const world = { start:vi.fn(), pause:vi.fn(), reset:vi.fn(), dispose:vi.fn() }
  const device = { createWorld:vi.fn().mockRejectedValueOnce(Error('load failed')).mockResolvedValue(world), dispose:vi.fn() }
  const open = vi.fn(async () => device)
  const runtime = new GameRuntime(open)
  await Promise.all([runtime.initialize(canvas),runtime.initialize(canvas)])
  expect(open).toHaveBeenCalledTimes(1)
  await expect(runtime.loadWorld(manifest)).rejects.toThrow('load failed')
  await runtime.loadWorld(manifest)
  runtime.start(); runtime.pause(); runtime.resume(); await runtime.resetWorld()
  expect(world.start).toHaveBeenCalledTimes(2)
  expect(world.reset).toHaveBeenCalledOnce()
  runtime.dispose(); runtime.dispose()
  expect(world.dispose).toHaveBeenCalledOnce()
  expect(device.dispose).toHaveBeenCalledOnce()
})
it('reclaims a device acquired after disposal', async () => {
  const device = { createWorld:vi.fn(), dispose:vi.fn() }
  const runtime = new GameRuntime(async () => device)
  const loading = runtime.initialize(canvas)
  runtime.dispose()
  await expect(loading).rejects.toThrow('disposed')
  expect(device.dispose).toHaveBeenCalledOnce()
})
