import { worldSchema, type WorldEntity, type Vector3Data, type ComponentConfig } from '@room/schemas'

const entities: WorldEntity[] = []
const clay = '#bb6b42', sage = '#65877b', wood = '#b58658', dark = '#4e5142', cream = '#e5d9bd'
function piece(id: string, position: Vector3Data, scale: Vector3Data, color: string, asset = 'box', components: ComponentConfig[] = [], mass = 0) {
  entities.push({ id, name:id.replaceAll('-', ' '), asset:{id:asset,version:asset==='cylinder'||asset==='door'?2:1}, enabled:true, tags:['development-fixture',color,...(id==='worktop'||id==='window-sill'?['fixed-target']:[])],
    transform:{position,rotation:[0,0,0,1],scale}, components:[
      {type:'rigidBody', motionType: mass ? 'dynamic' : 'static', mass, friction:0.65,restitution:0.04}, ...components
    ] })
}
const grab = (allowThrowing = true): ComponentConfig => ({type:'grabbable',allowRotation:true,allowThrowing,maxHoldDistance:2.8})
const recover: ComponentConfig = {type:'resettable',resetWhenLost:true}
piece('floor',[0,-0.1,0],[8,0.2,7], '#c09b75')
piece('back-wall',[0,1.7,-3.5],[8,3.4,0.2], cream)
piece('left-wall',[-4,1.7,0],[0.2,3.4,7], '#c7c8aa')
piece('right-wall',[4,1.7,0],[0.2,3.4,7], cream)
piece('front-wall',[0,1.7,3.5],[8,3.4,0.2], cream)
piece('ceiling',[0,3.55,0],[8,0.2,7], '#f3e7c9')
piece('worktop',[0,0.9,-0.6],[2.55,0.12,1.15],wood,'box',[{type:'inspectable',conceptId:'table',interactionDistance:2.5}])
for (const x of [-1.08,1.08]) for (const z of [-1.02,-0.18]) piece('leg-'+x+'-'+z,[x,0.44,z],[0.1,0.88,0.1],dark)
for (const [id,x] of [['mug',0],['mug-spare',0.88]] as const) {
  piece(id,[x,1.10,-0.2],[0.24,0.28,0.24],clay,'mug',[grab(),recover,{type:'inspectable',conceptId:'mug',interactionDistance:2.5}],0.45)
}
piece('bowl',[-0.54,1.04,-0.5],[0.36,0.16,0.36],sage,'bowl',[grab(),recover],0.65)
piece('tea-tin',[0.66,1.12,-0.65],[0.22,0.32,0.22], '#dbb864','cylinder',[grab(false),recover],1)
piece('tea-tin-spare',[-0.95,1.12,-0.85],[0.22,0.32,0.22], '#dbb864','cylinder',[grab(false),recover],1)
piece('ball',[1.65,0.16,0.4],[0.32,0.32,0.32],sage,'sphere',[grab(),recover],0.4)
for (const [prefix,x,w,h] of [['cabinet',-2.45,1.35,1.6],['fridge',2.55,1.0,2.0]] as const) {
  const z = -2.75
  piece(prefix+'-base',[x,0.12,z],[w,0.24,0.86],dark)
  piece(prefix+'-top',[x,h,z],[w,0.10,0.86],wood)
  piece(prefix+'-back',[x,h/2,z-0.38],[w,h,0.10],sage)
  for (const sign of [-1,1]) piece(prefix+'-side-'+sign,[x+sign*(w/2-0.045),h/2,z],[0.09,h,0.78],wood)
  piece(prefix+'-shelf',[x,0.75,z],[w-0.18,0.07,0.73],wood)
  piece(prefix+'-door',[x,h/2+0.10,z+0.47],[w-0.06,h-0.24,0.08],prefix==='fridge'? '#c5c8af':sage,'door',
    [grab(false),{type:'hinged',node:'root',pivot:[-(w-0.06)/2,0,0],axis:[0,1,0],minAngle:-105,maxAngle:0},recover],3)
}
piece('drawer-bench',[0,1.05,-2.65],[1.85,0.12,0.95],wood)
piece('drawer-support-left',[-0.86,0.52,-2.65],[0.10,1.04,0.9],dark)
piece('drawer-support-right',[0.86,0.52,-2.65],[0.10,1.04,0.9],dark)
piece('drawer',[0,0.79,-2.60],[1.55,0.32,0.8],clay,'drawer',[grab(false),{type:'sliding',node:'root',axis:[0,0,1],minDistance:0,maxDistance:0.64},recover],2)
piece('window-frame',[0,2.15,-3.37],[2.65,1.35,0.09],wood)
piece('window-glass',[0,2.15,-3.31],[2.48,1.18,0.045], '#a0c5c3')
for (const x of [-0.82,0,0.82]) piece('window-bar-'+x,[x,2.15,-3.27],[0.045,1.2,0.04],cream)
piece('window-rail',[0,2.12,-3.26],[2.5,0.055,0.05],cream)
piece('window-sill',[0,1.47,-3.24],[2.8,0.09,0.3],wood)
export const sandboxWorld = worldSchema.parse({
  schemaVersion:1,id:'workshop',version:4,name:'The workshop',description:'Primitive physics development fixture',
  spawn:{ position:[0,0.9,1.4],rotation:[0,0,0,1],scale:[1,1,1] },environment:{lightingProfile:'workshop-day',gravity:[0,-9.81,0]},
  bounds:{minimum:[-5,-3,-5],maximum:[5,5,5]},supportedLanguages:['ja'],
  dependencies:[...new Map(entities.map(e => [e.asset.id,e.asset])).values()],entities
})



export function exportedDoorWorld() {
  const world=structuredClone(sandboxWorld)
  world.id='exported-door-check'
  const door=world.entities.find(e=>e.id==='cabinet-door')!
  door.transform.position=[-2.45,0.9,0.2]
  door.asset={id:'door',version:3}
  door.components=door.components.filter(c=>c.type!=='hinged')
  door.components.push({type:'assetPhysics'},{type:'assetHinge',node:'PART_door'})
  world.dependencies.push(door.asset)
  return world
}
