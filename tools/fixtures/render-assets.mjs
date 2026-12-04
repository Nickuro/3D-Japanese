// Deterministic development fixtures. All geometry below is authored in metres.
import { mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
const output=fileURLToPath(new URL('../../apps/game/public/fixtures/',import.meta.url))
mkdirSync(output,{recursive:true})
function geometry(kind){
  const position=[],normal=[]
  function triangle(a,b,c){
    const ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i])
    const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]]
    const len=Math.hypot(...n)
    position.push(...a,...b,...c)
    for(let i=0;i<3;i++)normal.push(...n.map(v=>v/len))
  }
  const count=kind==='round'?24:4
  function ring(i,y){
    if(kind==='box'){const [x,z]=[[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]][i%4];return [x,y,z]}
    const angle=-i*2*Math.PI/count
    return [Math.cos(angle)*.5,y,Math.sin(angle)*.5]
  }
  for(let i=0;i<count;i++){
    const a=ring(i,-.5),b=ring(i+1,-.5),c=ring(i+1,.5),d=ring(i,.5)
    triangle(a,b,d);triangle(b,c,d);triangle([0,.5,0],d,c);triangle([0,-.5,0],b,a)
  }
  return {position,normal}
}
const registry=[]
function fixture(id,title,dimensions,kind,profiles,nodes,meshes,colliders,pivot,part){
  const positions=geometry(kind)
  const n=positions.position.length/3
  const bin=Buffer.concat([positions.position,positions.normal].map(arr=>Buffer.from(new Float32Array(arr).buffer)))
  const gltf={asset:{version:'2.0',generator:'Object Study fixture generator'},scene:0,scenes:[{nodes:[0]}],nodes,
    meshes:profiles.map((_,i)=>({primitives:[{attributes:{POSITION:0,NORMAL:1},material:i}]})),
    materials:profiles.map(name=>({name:'MAT_'+name})),buffers:[{byteLength:bin.length}],
    bufferViews:[0,1].map(i=>({buffer:0,byteOffset:i*bin.length/2,byteLength:bin.length/2})),
    accessors:[0,1].map(i=>({bufferView:i,componentType:5126,count:n,type:'VEC3',...(i===0?{min:[-.5,-.5,-.5],max:[.5,.5,.5]}:{})}))}
  const json=Buffer.from(JSON.stringify(gltf))
  const aligned=Buffer.alloc(Math.ceil(json.length/4)*4,32);json.copy(aligned)
  const head=Buffer.alloc(20);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+aligned.length+bin.length,8);head.writeUInt32LE(aligned.length,12);head.write('JSON',16)
  const chunk=Buffer.alloc(8);chunk.writeUInt32LE(bin.length);chunk.write('BIN',4)
  const glb=Buffer.concat([head,aligned,chunk,bin])
  const file=id+'-v2.glb'
  writeFileSync(output+'/'+file,glb)
  registry.push({schemaVersion:1,id,version:2,title,model:'/fixtures/'+file,sha256:createHash('sha256').update(glb).digest('hex'),dimensions,meshes,colliders,pivot,parts:part?[part]:[],
    source:{creator:'Object Study project',path:'tools/fixtures/render-assets.mjs',history:'Original procedural verification geometry, revision 2.'},
    licence:{id:'LicenseRef-ProjectFixture',attribution:'Object Study development fixture',terms:'Project-authored geometry for use in this game and its verification builds.'}})
}
fixture('cylinder','Tea canister',[.22,.32,.22],'round',['metal','plastic'],[
 {name:'ROOT',children:[1,2,3,4]},{name:'MESH_body',mesh:0,scale:[.22,.286,.22],translation:[0,-.017,0]},
 {name:'MESH_lid',mesh:1,scale:[.22,.034,.22],translation:[0,.143,0]},
 {name:'COL_body',mesh:0,scale:[.22,.32,.22]},{name:'PIVOT_body'}],
 [{node:'MESH_body',profile:'metal'},{node:'MESH_lid',profile:'plastic'}],[{node:'COL_body',shape:'cylinder'}],'PIVOT_body')
fixture('door','Hinged cabinet door',[1.29,1.36,.08],'box',['wood','metal'],[
 {name:'ROOT',children:[1]}, {name:'PIVOT_door',translation:[-.645,0,0],children:[2]},
 {name:'PART_door',translation:[.645,0,0],children:[3,4,5]},
 {name:'MESH_panel',mesh:0,scale:[1.29,1.36,.08]},{name:'MESH_pull',mesh:1,scale:[.045,.22,.08],translation:[.4128,0,.08]},
 {name:'COL_door',mesh:0,scale:[1.29,1.36,.08]}],
 [{node:'MESH_panel',profile:'wood'},{node:'MESH_pull',profile:'metal'}],[{node:'COL_door',shape:'box'}],'PIVOT_door',
 {node:'PART_door',pivot:'PIVOT_door',collider:'COL_door',axis:[0,1,0],limitsDegrees:[-105,0]})
writeFileSync(output+'/manifest.json',JSON.stringify(registry,null,2)+'\n')
