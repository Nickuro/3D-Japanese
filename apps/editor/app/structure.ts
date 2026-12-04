import {worldSchema,type WorldManifest,type WorldEntity,type Vector3Data} from '@room/schemas'

export const sides=['North','East','South','West'] as const
export type Side=typeof sides[number]
export type Opening={id:string,kind:'Door'|'Window',offset:number,width:number,sill:number,height:number}
export type Surface='tile'|'plaster'
export type Wall={id:string,material:Surface,from:number,to:number,openings:Opening[]}
export type Floor={id:string,material:Surface,x:number,z:number,width:number,depth:number,elevation:number,thickness:number,tile:number}
export type Structure={
  schemaVersion:1,worldId:string,revision:number, floor:Floor|null,walls:Wall[],height:number,thickness:number,
  ceiling:{id:string,material:Surface,thickness:number}|null
}
export const emptyStructure=(worldId:string):Structure=>({schemaVersion:1,worldId,revision:1,floor:null,walls:[],height:2.6,thickness:.15,ceiling:null})
export function corners(f:Floor):[number,number][]{
  return [[f.x,f.z],[f.x+f.width,f.z],[f.x+f.width,f.z+f.depth],[f.x,f.z+f.depth]]
}
export function span(f:Floor,w:Wall){return w.from%2===0?f.width:f.depth}
function positive(field:string,n:number){
  if(!Number.isFinite(n)||n<=0)throw Error(field+' must be a positive dimension in metres.')
}
function validate(d:Structure){
  const f=d.floor
  if(!f)return
  for(const key of ['width','depth','thickness','tile'] as const)positive('Floor '+key,f[key])
  if(![f.x,f.z,f.elevation].every(Number.isFinite))throw Error('Floor origin and elevation must be finite.')
  positive('Wall height',d.height);positive('Wall thickness',d.thickness)
  if(d.ceiling)positive('Ceiling thickness',d.ceiling.thickness)
  for(const wall of d.walls){
    const length=span(f,wall)
    for(const [i,a] of wall.openings.entries()){
      const field=sides[wall.from]+' '+a.kind+' '+a.id
      positive(field+' width',a.width);positive(field+' height',a.height)
      if(!Number.isFinite(a.offset)||a.offset<0||a.offset+a.width>length+1e-9)
        throw Error(field+' offset / width must fit within the '+length+' m wall.')
      if(!Number.isFinite(a.sill)||a.sill<0||a.sill+a.height>d.height+1e-9)
        throw Error(field+' sill / height must fit below '+d.height+' m.')
      for(const b of wall.openings.slice(0,i)){
        if(a.offset<b.offset+b.width-1e-9 && b.offset<a.offset+a.width-1e-9 &&
           a.sill<b.sill+b.height-1e-9 && b.sill<a.sill+a.height-1e-9)
          throw Error(field+' offset / sill overlaps '+b.kind+' '+b.id+'. Move or resize the opening.')
      }
    }
  }
}

export function compileStructure(d:Structure):WorldManifest{
  validate(d)
  const f=d.floor,entities:WorldEntity[]=[]
  function box(id:string,name:string,position:Vector3Data,scale:Vector3Data,material:'tile'|'plaster',owner:string){
    entities.push({id,name,asset:{id:'box',version:1},enabled:true,tags:[],transform:{position,scale,rotation:[0,0,0,1]},
      components:[{type:'rigidBody',motionType:'static',mass:0,friction:.8,restitution:0},
        {type:'structuralSurface',owner,material,repeatMetres:f!.tile}]})
  }
  const cx=f?f.x+f.width/2:0,cz=f?f.z+f.depth/2:0,y=f?.elevation??0
  if(f){
    box(f.id,'Floor',[cx,y-f.thickness/2,cz],[f.width,f.thickness,f.depth],f.material,f.id)
    const points=corners(f)
    for(const wall of [...d.walls].sort((a,b)=>a.from-b.from)){
      const [x,z]=points[wall.from]!,[ex,ez]=points[wall.to]!,length=span(f,wall)
      const dx=(ex-x)/length,dz=(ez-z)/length,horizontal=wall.from%2===0
      // North/south solids cap the two side walls at the corners.
      const endCap=horizontal?d.thickness:0
      // Cut vertical strips at jambs. Full-height piers stay continuous even
      // when a neighbouring aperture introduces a different sill or head.
      const holes=[...wall.openings].sort((a,b)=>a.offset-b.offset || (a.id<b.id?-1:1))
      const cuts=new Map<number,string>([[-endCap,'start'],[length+endCap,'end']])
      for(const a of holes){
        if(!cuts.has(a.offset))cuts.set(a.offset,a.id+'-left')
        const right=Math.min(length,a.offset+a.width)
        if(!cuts.has(right))cuts.set(right,a.id+'-right')
      }
      const boundaries=[...cuts.keys()].sort((a,b)=>a-b)
      let first=true
      for(let i=1;i<boundaries.length;i++){
        const left=boundaries[i-1]!,right=boundaries[i]!,width=right-left,u=(left+right)/2
        if(width<=1e-9)continue
        let bottom=0,edge='base'
        function solid(top:number){
          if(top-bottom<=1e-9)return
          const id=first?wall.id:wall.id+'/'+cuts.get(left)+'/'+edge
          first=false
          box(id,sides[wall.from]+' wall',[x+u*dx+dz*d.thickness/2,y+(bottom+top)/2,z+u*dz-dx*d.thickness/2],
            horizontal?[width,top-bottom,d.thickness]:[d.thickness,top-bottom,width],wall.material,wall.id)
        }
        const column=holes.filter(a=>a.offset<u&&a.offset+a.width>u).sort((a,b)=>a.sill-b.sill)
        for(const a of column){
          solid(a.sill)
          bottom=a.sill+a.height
          edge=a.id+'-head'
        }
        solid(d.height)
      }
    }
    if(d.ceiling)box(d.ceiling.id,'Ceiling',[cx,y+d.height+d.ceiling.thickness/2,cz],[f.width,d.ceiling.thickness,f.depth],d.ceiling.material,d.ceiling.id)
  }
  return worldSchema.parse({schemaVersion:1,id:d.worldId,version:d.revision,name:'Construction study',description:'Session-local structural compilation',
    spawn:{position:[cx,y+.9,cz],rotation:[0,0,0,1],scale:[1,1,1]},environment:{lightingProfile:'workshop-day',gravity:[0,-9.81,0]},
    bounds:{minimum:[(f?.x??0)-6,y-5,(f?.z??0)-6],maximum:[(f?.x??0)+(f?.width??1)+6,y+d.height+5,(f?.z??0)+(f?.depth??1)+6]},
    entities,dependencies:entities.length?[{id:'box',version:1}]:[],supportedLanguages:[]})
}
