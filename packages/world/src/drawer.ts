import type { Vector3Data } from '@room/schemas'
export function drawerPanels([w,h,d]: Vector3Data): {center:Vector3Data,size:Vector3Data}[] {
  const t = 0.045
  return [
    {center:[0,(t-h)/2,0],size:[w,t,d]},
    {center:[0,0,(d-t)/2],size:[w,h,t]}, {center:[0,0,(t-d)/2],size:[w,h,t]},
    {center:[(t-w)/2,0,0],size:[t,h,d-2*t]}, {center:[(w-t)/2,0,0],size:[t,h,d-2*t]}
  ]
}
