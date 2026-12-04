<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { Engine, Scene, FreeCamera, Vector3, HemisphericLight, MeshBuilder, HavokPlugin, PhysicsAggregate, PhysicsShapeType } from '@babylonjs/core'
import HavokPhysics from '@babylonjs/havok'
import wasmUrl from '@babylonjs/havok/lib/esm/HavokPhysics.wasm?url'

const canvas = ref<HTMLCanvasElement>()
const status = ref('Loading Havok…')
let engine: Engine | undefined
let disposed = false
onBeforeUnmount(() => { disposed = true; engine?.dispose() })
onMounted(async () => {
  try {
    const havok = await HavokPhysics({ locateFile: () => wasmUrl })
    if (disposed || !canvas.value) return
    engine = new Engine(canvas.value, true)
    if (engine.webGLVersion < 2) throw new Error('Enable WebGL 2 hardware acceleration and reload.')
    const scene = new Scene(engine)
    scene.useRightHandedSystem = true
    const camera = new FreeCamera('camera', new Vector3(0, 2, 5), scene)
    camera.setTarget(Vector3.Zero())
    new HemisphericLight('light', Vector3.Up(), scene)
    scene.enablePhysics(new Vector3(0, -9.81, 0), new HavokPlugin(true, havok))
    const floor = MeshBuilder.CreateBox('fixture floor', { width: 5, depth: 5, height: 0.2 }, scene)
    floor.position.y = -0.1
    new PhysicsAggregate(floor, PhysicsShapeType.BOX, { mass: 0 }, scene)
    const box = MeshBuilder.CreateBox('development fixture', { size: 0.5 }, scene)
    box.position.y = 1.25
    new PhysicsAggregate(box, PhysicsShapeType.BOX, { mass: 1 }, scene)
    engine.runRenderLoop(() => {
      scene.render()
      status.value = 'WebGL 2 · Havok · fixture height ' + box.position.y.toFixed(3) + ' m'
    })
  } catch (error) { engine?.dispose(); status.value = String(error) }
})
</script>
<template><canvas ref="canvas" width="800" height="450" aria-label="Falling box compatibility fixture" /><p role="status">{{ status }}</p></template>
