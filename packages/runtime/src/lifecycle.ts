import { worldSchema, type WorldManifest } from '@room/schemas'

export interface RuntimeWorld {
  start(): void
  pause(): void
  reset(): void
  dispose(): void
}
export interface RuntimeDevice {
  createWorld(manifest: WorldManifest): Promise<RuntimeWorld>
  dispose(): void
}
export class GameRuntime {
  private device?: RuntimeDevice
  private world?: RuntimeWorld
  private initialization?: Promise<void>
  private canvas?: HTMLCanvasElement
  private loading = false
  private disposed = false
  private generation = 0
  constructor(private open: (canvas: HTMLCanvasElement) => Promise<RuntimeDevice>) {}
  initialize(canvas: HTMLCanvasElement): Promise<void> {
    if (this.disposed || (this.canvas && this.canvas !== canvas)) return Promise.reject(new Error('Runtime unavailable for this canvas'))
    if (this.initialization) return this.initialization
    this.canvas = canvas
    this.initialization = Promise.resolve().then(() => this.open(canvas)).then(device => {
      if (this.disposed) { device.dispose(); throw new Error('Runtime disposed during initialization') }
      this.device = device
    }).catch(error => { this.canvas = undefined; this.initialization = undefined; throw error })
    return this.initialization
  }
  async loadWorld(input: WorldManifest) {
    if (!this.device || this.disposed || this.loading) throw new Error('World loader unavailable')
    const manifest = worldSchema.parse(input)
    const token = ++this.generation
    this.loading = true
    try {
      const next = await this.device.createWorld(manifest)
      if (this.generation !== token) { next.dispose(); throw new Error('World load cancelled') }
      this.world?.dispose()
      this.world = next
    } finally { if (this.generation === token) this.loading = false }
  }
  start() { if (!this.world) throw new Error('Load a world first'); this.world.start() }
  resume() { this.start() }
  pause() { this.world?.pause() }
  async resetWorld() { if (!this.world) throw new Error('Load a world first'); this.world.reset() }
  async unloadWorld() { ++this.generation; this.loading = false; this.world?.dispose(); this.world = undefined }
  dispose() {
    if (this.disposed) return
    this.disposed = true
    void this.unloadWorld()
    this.device?.dispose()
    this.device = undefined
  }
}
