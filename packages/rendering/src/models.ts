import {measureBody} from './body-geometry'
import type {AssetBodyGeometry} from '@room/schemas'
import type {MaterialLibrary} from './profiles'
import { LoadAssetContainerAsync, Mesh, TransformNode, Vector3, type Scene, type AssetContainer, type InstantiatedEntries } from '@babylonjs/core'
import '@babylonjs/loaders/glTF/2.0'
import type { AssetManifest, WorldEntity } from '@room/schemas'

type Entry = { container:Promise<AssetContainer>, references:number }
export class ModelCache {
  private entries=new Map<string,Entry>()
  private handles=new Set<()=>void>()
  private closed=false
  constructor(private scene:Scene,private read:(asset:AssetManifest)=>Promise<Uint8Array>,private profiles:MaterialLibrary) {}

  async attach(asset:AssetManifest,entity:{id:string,transform:Pick<WorldEntity['transform'],'scale'>},parent:Mesh,onBody?:(geometry:AssetBodyGeometry)=>void){
    if(this.closed)throw Error('Model cache has been disposed')
    const key=asset.id+'@'+asset.version
    let entry=this.entries.get(key)
    if(!entry){
      const container=this.read(asset).then(bytes=>LoadAssetContainerAsync(bytes,this.scene,{pluginExtension:'.glb',name:asset.model,pluginOptions:{gltf:{skipMaterials:true,createInstances:false}}}))
      entry={container,references:0}
      this.entries.set(key,entry)
    }
    entry.references++
    let container:AssetContainer|undefined
    let instance:InstantiatedEntries|undefined
    const release=()=>{
      if(!this.handles.delete(release))return
      instance?.dispose()
      if(--entry.references===0){
        this.entries.delete(key)
        if(container)container.dispose()
        else void entry.container.then(loaded=>loaded.dispose(),()=>{})
      }
    }
    this.handles.add(release)
    try{
      container=await entry.container
      if(this.closed)throw Error("Model load cancelled during disposal")
      instance=container.instantiateModelsToScene(name=>name,false,{doNotInstantiate:true})
      for(const root of instance.rootNodes){
        if(!(root instanceof TransformNode))continue
        root.parent=parent
        root.scaling.multiplyInPlace(Vector3.FromArray(entity.transform.scale).divide(Vector3.FromArray(asset.dimensions)))
        for(const child of root.getChildMeshes()){
          const slot=asset.meshes.find(m=>m.node===child.name)
          child.setEnabled(!!slot)
          child.isPickable=!!slot
          if(slot)child.material=this.profiles(slot.profile)
          child.metadata={entityId:entity.id,asset:key,node:child.name,profile:slot?.profile}
        }
      }
      if(onBody)onBody(measureBody(asset,parent.getDescendants().filter((n):n is TransformNode=>n instanceof TransformNode),parent))
      return release
    }catch(error){release();throw error}
  }
  counts(){return {containers:this.entries.size,handles:this.handles.size}}
  dispose(){this.closed=true;for(const release of this.handles)release()}
}
