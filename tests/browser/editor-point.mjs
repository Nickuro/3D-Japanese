import {Matrix,Vector3} from '../../apps/game/node_modules/@babylonjs/core/Maths/math.vector.js'

export async function clickEditorPoint(page,x,y,z){
  const canvas=page.locator('.viewport canvas')
  await canvas.scrollIntoViewIfNeeded()
  const box=await canvas.boundingBox(),target=new Vector3(0,.49,0)
  const eye=target.add(new Vector3(Math.cos(1.24)*Math.sin(1.22),Math.cos(1.22),Math.sin(1.24)*Math.sin(1.22)).scale(3.6))
  const view=Matrix.LookAtRH(eye,target,Vector3.Up())
  const projection=Matrix.PerspectiveFovRH(.8,box.width/box.height,.01,10000)
  const projected=Vector3.TransformCoordinates(new Vector3(x,y,z),view.multiply(projection))
  await canvas.click({position:{x:(1+projected.x)*box.width/2,y:(1-projected.y)*box.height/2}})
}
