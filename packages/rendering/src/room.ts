import {structuralMaterials} from './structural-materials'
import { kitchenLights,materialLibrary } from './profiles'
import { Engine, Scene, FreeCamera, Vector3, Quaternion, Color3, Color4, Mesh, MeshBuilder, StandardMaterial, Camera } from '@babylonjs/core'
import type { WorldManifest, Vector3Data } from '@room/schemas'

export function openEngine(canvas:HTMLCanvasElement) {
  const hints = 'Enable WebGL 2 hardware acceleration in a desktop browser and reload.'
  let engine: Engine
  try { engine = new Engine(canvas,true) }
  catch (error) { throw new Error(hints + ' ' + String(error)) }
  if (engine.webGLVersion < 2) { engine.dispose(); throw new Error(hints) }
  return engine
}
type Panels = (size:Vector3Data) => {center:Vector3Data,size:Vector3Data}[]
export function renderRoom(engine:Engine, world:WorldManifest, panels:Panels, imported:ReadonlySet<string> = new Set()) {
  const scene = new Scene(engine)
  try {
    scene.useRightHandedSystem = true
    scene.clearColor = new Color4(0.83,0.81,0.73,1)
    const camera = new FreeCamera('eyes',Vector3.FromArray(world.spawn.position),scene)
    camera.inputs.clear()
    camera.minZ = 0.035
    camera.maxZ = 40
    camera.fovMode = Camera.FOVMODE_HORIZONTAL_FIXED
    camera.fov = 85*Math.PI/180
    camera.position.y += 0.75
    camera.setTarget(camera.position.add(new Vector3(0,-0.34,-1)))
    kitchenLights(scene)
    const profiles=materialLibrary(scene)
    const surfaceMaterial=structuralMaterials(scene)
    const materials = new Map<string,StandardMaterial>()
    function material(hex:string) {
      let m = materials.get(hex)
      if (!m) { m=new StandardMaterial(hex,scene); m.diffuseColor=Color3.FromHexString(hex); m.specularColor=new Color3(0.06,0.06,0.06); materials.set(hex,m) }
      return m
    }
    const meshes = new Map<string,Mesh>()
    for (const e of world.entities.filter(e=>e.enabled)) {
      const [w,h,d] = e.transform.scale
      const id=e.asset.id
      let mesh: Mesh
      const hasModel=imported.has(id+'@'+e.asset.version)
      if (id==='drawer'||hasModel) mesh=new Mesh(e.id,scene)
      else if (id==='sphere') {mesh=MeshBuilder.CreateSphere(e.id,{diameter:w,segments:16},scene)}
      else if (['mug','bowl','cylinder'].includes(id)) mesh=MeshBuilder.CreateCylinder(e.id,{height:h,diameterTop:w,diameterBottom:id==='bowl'?w*0.52:w*0.92,tessellation:32},scene)
      else mesh=MeshBuilder.CreateBox(e.id,{width:w,height:h,depth:d},scene)
      mesh.position=Vector3.FromArray(e.transform.position)
      mesh.rotationQuaternion=Quaternion.FromArray(e.transform.rotation)
      mesh.metadata={entityId:e.id}
      const tint=e.tags.find(t=>t.startsWith('#')) ?? '#c5ac86'
      mesh.material=id==='mug'||id==='bowl'?profiles('ceramic',tint):e.id==='worktop'||e.id==='floor'?profiles('wood',tint):material(tint)
      const surface=e.components.find(c=>c.type==='structuralSurface')
      if(surface)surfaceMaterial(mesh,surface.material,surface.repeatMetres)
      meshes.set(e.id,mesh)
      const detail=(m:Mesh,offset:Vector3Data,color?:string) => {
        m.parent=mesh; m.position=Vector3.FromArray(offset); m.material=color?material(color):mesh.material; m.metadata=mesh.metadata
      }
      if (hasModel) continue
      if (id==='drawer') for (const p of panels(e.transform.scale)) {
        const [width,height,depth]=p.size
        detail(MeshBuilder.CreateBox('drawer panel',{width,height,depth},scene),p.center)
      }
      if (id==='door'||id==='drawer') detail(MeshBuilder.CreateBox('brass pull',{width:id==='door'?0.045:0.28,height:id==='door'?0.22:0.055,depth:0.08},scene),[id==='door'?w*0.32:0,0,d/2+0.04],'#ba9554')
      if (id==='mug') {
        const handle=MeshBuilder.CreateTorus('handle',{diameter:w*0.76,thickness:0.036,tessellation:24},scene)
        handle.rotation.x=Math.PI/2; detail(handle,[w*0.51,0,0])
      }
      if (id==='bowl'||id==='mug') detail(MeshBuilder.CreateCylinder('interior',{diameter:w*0.86,height:0.003,tessellation:32},scene),[0,h/2,0],id==='mug'?'#663b29':'#52675c')
    }
    return {scene,camera,meshes,profiles}
  } catch(error) {scene.dispose(); throw error}
}





