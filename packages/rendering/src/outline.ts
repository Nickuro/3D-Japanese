import { Color3, Mesh, SelectionOutlineLayer, type Scene } from '@babylonjs/core'

export function interactionOutline(scene:Scene,roots:Map<string,Mesh>){
 const layer=new SelectionOutlineLayer('interaction target',scene,{mainTextureRatio:1})
 layer.outlineColor=Color3.FromHexString('#fff1a6')
 layer.outlineThickness=3
 layer.useDepthOcclusion=true
 layer.occlusionStrength=1
 layer.occlusionThreshold=0.00015
 let selected:string|undefined
 function select(id?:string){
   if(selected===id)return
   layer.clearSelection()
   selected=id
   const root=id?roots.get(id):undefined
   if(root){
     const visible=[root,...root.getChildMeshes()].filter(m=>m.isEnabled()&&m.isVisible&&m.getTotalVertices()>0)
     if(visible.length)layer.addSelection(visible)
   }
 }
 return {select,current:()=>selected,quality:(low:boolean)=>{layer.outlineThickness=low?2.5:3},dispose:()=>layer.dispose()}
}

