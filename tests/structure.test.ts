import {describe,expect,it} from 'vitest'
import {compileStructure,emptyStructure,type Opening,type Structure} from '../apps/editor/app/structure'

function shell():Structure{
  return {...emptyStructure('fixed-test-world'),floor:{id:'slab',material:'tile',x:-2,z:-2,width:4,depth:4,elevation:.2,thickness:.2,tile:.5},
    walls:[{id:'north',from:0,to:1,material:'plaster',openings:[]}],ceiling:{id:'lid',material:'plaster',thickness:.12}}
}
const aperture=(id:string,sill:number,height:number):Opening=>({id,kind:'Window',offset:1,width:1,sill,height})
describe('structural compilation',()=>{
  it('keeps vertically stacked apertures open, including their shared edge',()=>{
    const d=shell()
    d.walls[0]!.openings=[aperture('high',1,1),aperture('low',0,1)]
    const first=compileStructure(d)
    const solids=first.entities.filter(e=>e.components.some(c=>c.type==='structuralSurface'&&c.owner==='north'))
    const area=solids.reduce((n,e)=>n+e.transform.scale[0]*e.transform.scale[1],0)
    expect(area).toBeCloseTo((4+.3)*2.6-2,8)
    // Reordering authored openings does not affect compiled solids or IDs.
    d.walls[0]!.openings.reverse()
    expect(compileStructure(d)).toEqual(first)
    expect(new Set(first.entities.map(e=>e.id)).size).toBe(first.entities.length)
    expect(first.entities.find(e=>e.id==='lid')!.transform.position[1]).toBeCloseTo(2.86)
  })
  it('rejects edits to the shell that would invalidate existing apertures',()=>{
    const d=shell()
    d.walls[0]!.openings=[aperture('window',1,1)]
    d.height=1.9
    expect(()=>compileStructure(d)).toThrow(/sill \/ height/)
    d.height=2.6;d.floor!.width=1.99
    expect(()=>compileStructure(d)).toThrow(/offset \/ width/)
  })
})
