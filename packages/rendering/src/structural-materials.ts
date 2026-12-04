import {Color3,DynamicTexture,StandardMaterial,Texture,VertexBuffer,type Mesh,type Scene} from '@babylonjs/core'

// Use physical vertex coordinates so resizing a box extends the pattern at fixed pitch.
export function structuralMaterials(scene:Scene){
  const materials=new Map<string,StandardMaterial>()
  return (mesh:Mesh,kind:'tile'|'plaster',pitch:number)=>{
    const positions=mesh.getVerticesData(VertexBuffer.PositionKind)!
    const normals=mesh.getVerticesData(VertexBuffer.NormalKind)!
    const uv:number[]=[]
    for(let i=0;i<positions.length;i+=3){
      const x=positions[i]!,y=positions[i+1]!,z=positions[i+2]!
      if(Math.abs(normals[i+1]!)>.5)uv.push(x/pitch,z/pitch)
      else if(Math.abs(normals[i]!)>.5)uv.push(z/pitch,y/pitch)
      else uv.push(x/pitch,y/pitch)
    }
    mesh.setVerticesData(VertexBuffer.UVKind,uv)
    let material=materials.get(kind)
    if(!material){
      material=new StandardMaterial('structure-'+kind,scene)
      material.specularColor=new Color3(.04,.04,.04)
      material.diffuseColor=Color3.FromHexString(kind==='tile'?'#c2c8b0':'#e7d9bb')
      if(kind==='tile'){
        const texture=new DynamicTexture('ceramic tile',{width:128,height:128},scene,true)
        texture.wrapU=Texture.WRAP_ADDRESSMODE
        texture.wrapV=Texture.WRAP_ADDRESSMODE
        const ctx=texture.getContext()
        ctx.fillStyle='#a3a58e';ctx.fillRect(0,0,128,128)
        ctx.fillStyle='#f3f1df';ctx.fillRect(2,2,124,124)
        texture.update()
        material.diffuseTexture=texture
      }
      materials.set(kind,material)
    }
    mesh.material=material
  }
}
