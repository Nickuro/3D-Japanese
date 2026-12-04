import { Color3, DirectionalLight, HemisphericLight, Scene, ShaderMaterial, Vector3 } from '@babylonjs/core'
import type {MaterialProfile} from '@room/schemas'
export const profileNames:MaterialProfile[]=['wood','ceramic','metal','glass','fabric','plastic']
const colors:Record<MaterialProfile,string>={wood:'#bf895b',ceramic:'#bce2d0',metal:'#b2b9b4',glass:'#9cd7cf',fabric:'#a56353',plastic:'#ddb35a'}
const daylight=new Vector3(-0.6,-1,0.5).normalize()
export function kitchenLights(scene:Scene){
  const sky=new HemisphericLight('kitchen ambient',new Vector3(0.2,1,0.15),scene)
  sky.intensity=0.88;sky.groundColor=new Color3(0.49,0.44,0.37)
  const sun=new DirectionalLight('window daylight',daylight,scene);sun.intensity=0.62
}
const vertexSource=`
precision highp float;
attribute vec3 position,normal;
uniform mat4 world,worldViewProjection;
varying vec3 N,P,local;
void main(){
  vec3 a=world[0].xyz,b=world[1].xyz,c=world[2].xyz;
  N=normalize(mat3(cross(b,c),cross(c,a),cross(a,b))*normal);
  P=(world*vec4(position,1.)).xyz;local=position;
  gl_Position=worldViewProjection*vec4(position,1.);
}`
const fragmentSource=`
precision highp float;
varying vec3 N,P,local;
uniform vec3 base,lightDir,cameraPosition;
uniform float profile;
void main(){
  vec3 n=normalize(N),v=normalize(cameraPosition-P),l=normalize(lightDir),h=normalize(v+l);
  float d=dot(n,l), edge=1.-max(0.,dot(n,v)),s=max(0.,dot(n,h));
  float band=.68+.20*smoothstep(-.12,-.07,d)+.18*smoothstep(.58,.64,d);
  vec3 color=base*band;float alpha=1.;
  if(profile<.5){
    float rings=sin(39.*(local.y+.07*sin(local.x*11.)+.12*local.z));
    color*=.97+.065*smoothstep(.35,.86,rings);
  }else if(profile<1.5){
    color+=vec3(.27)*smoothstep(.94,.96,s)+.07*pow(edge,3.);
  }else if(profile<2.5){
    vec3 r=reflect(-v,n);
    float reflection=smoothstep(-.18,-.11,r.y)-.56*smoothstep(.25,.28,r.y)+.65*smoothstep(.65,.68,r.y);
    color=base*(.40+.63*reflection)+.19*pow(edge,2.)+.22*smoothstep(.95,.98,s);
  }else if(profile<3.5){
    float rim=pow(edge,1.7);
    color=mix(base,vec3(.95,1.,.99),rim)+.26*smoothstep(.92,.96,s);
    alpha=.21+.70*rim+.18*smoothstep(.92,.96,s);
  }else if(profile<4.5){
    vec2 weave=sin(190.*vec2(local.x+local.z,local.y));
    float fade=1.-smoothstep(.003,.018,max(fwidth(local.x+local.z),fwidth(local.y)));
    color*=.92+.045*weave.x*weave.y*fade;color+=.08*pow(edge,2.);
  }else{
    color+=.16*smoothstep(.72,.91,s)+.055*pow(edge,3.);
  }
  gl_FragColor=vec4(clamp(color,0.,1.),alpha);
}`
export function materialLibrary(scene:Scene){
 const cache=new Map<string,ShaderMaterial>()
 return (profile:MaterialProfile,tint=colors[profile])=>{
   const key=profile+'/'+tint
   let m=cache.get(key)
   if(!m){
     m=new ShaderMaterial('MAT_'+key,scene,{vertexSource,fragmentSource},{
       attributes:['position','normal'],uniforms:['world','worldViewProjection','base','profile','cameraPosition','lightDir'],
       needAlphaBlending:profile==='glass'
     })
     m.setColor3('base',Color3.FromHexString(tint));m.setVector3('lightDir',daylight.negate())
     m.setFloat('profile',profileNames.indexOf(profile));cache.set(key,m)
   }
   return m
 }
}
export type MaterialLibrary=ReturnType<typeof materialLibrary>
