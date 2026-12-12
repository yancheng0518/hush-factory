import * as T from './vendor/three.module.js'
import {H,S,tile,tiles,cell,dirs,stations} from './level'
import {surfaces,halo,rng} from './art'

const vertexShader=`
varying vec3 tint,normalW,point;
varying vec2 tex;
attribute vec3 shade;
uniform vec3 dye;
void main(){
  point=(modelMatrix*vec4(position,1.)).xyz;
  tex=uv;
  normalW=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
#ifdef BAKED
  tint=shade;
#else
  tint=dye;
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`
const fragmentShader=`
uniform sampler2D image;
uniform float lamp,seconds,alarm,signal,light,brightness,shock;
uniform vec3 front;
varying vec3 tint,normalW,point;
varying vec2 tex;
void main(){
  vec3 v=point-cameraPosition;
  float d=max(.01,length(v));
  vec3 dir=v/d;
  vec3 n=normalize(normalW);
  float facing=abs(dot(n,dir));
  vec3 albedo=vec3(1.);
#ifdef MAPPED
  albedo=texture2D(image,tex).rgb;
#endif
  vec3 col=tint;
  float falloff=max(0.,1.-d/30.);
#ifndef BAKED
  col*=.32+.43*max(dot(n,normalize(vec3(.5,1.,.22))),0.)+.28*facing;
#endif
  float radius=length(dir-front);
  float spot=(.28*exp(-radius*radius*9.)+.77*(1.-smoothstep(.105,.26,radius))+.11*exp(-pow(abs(radius-.195)*42.,2.)));
  float flash=lamp*spot*(.25+.75*facing)/(1.+d*d*.012);
  float emergency=alarm*(.5+.5*sin(seconds*6.+point.z*.63));
  vec3 red=vec3(1.,.055,.015);
  vec3 c=col*(light+emergency*red*.6+flash*vec3(1.36,1.3,1.11));
#ifdef BAKED
  c+=flash*vec3(.45,.42,.34)+emergency*red*.16;
#else
  c+=flash*col*.4;
#endif
  c=mix(c, tint*1.16,signal)*albedo;
#ifdef WET
  vec3 V=normalize(reflect(dir,n));
  float a=clamp(V.y,.06,1.);
  vec2 l=point.xz+V.xz*(3.48/a);
  vec2 f=abs(fract(l/3.6+.5)-.5);
  float spec=exp(-f.x*f.x*24.-f.y*f.y*10.)*.2;
  c+=(spec+flash*.18)*(.32+albedo.r*.85)*vec3(.67,.91,.94)*(1.-facing);
#endif
  c+=shock*vec3(.32,.46,.42)/(1.+d*d*.015);
  vec3 fog=mix(vec3(.023,.048,.052),vec3(.094,.021,.013),alarm);
  c=mix(fog,c,exp(-d*d*.0022));
  gl_FragColor=vec4(c*brightness,1.);
}`
export const scene=new T.Scene(), cam=new T.PerspectiveCamera(72,1,.035,46)
scene.background=new T.Color(0x060d0e)
const foreground=new T.Scene()
foreground.add(cam)
const random=rng(96)
const colors=new Map()
function rgb(code){
  if(!colors.has(code))colors.set(code,[(code>>16)/255,((code>>8)&255)/255,(code&255)/255])
  return colors.get(code)
}
export const uniforms={
  front:{value:new T.Vector3()},lamp:{value:1},light:{value:1},alarm:{value:0},seconds:{value:0},
  brightness:{value:1},shock:{value:0}
}
let renderer,glowMap,shadowMap,cloud
export const maps={}
const groups=new Map(), materials=new Map(), lamps=[]
export function init(){
  renderer=new T.WebGLRenderer({canvas:document.getElementById('viewport'),antialias:true,alpha:false,powerPreference:'high-performance'})
  resize()
  window.addEventListener('resize',resize)
  Object.assign(maps,surfaces())
  glowMap=halo();shadowMap=halo(true)
  for(const {x,z,zone} of tiles.values()){
    const toy=zone==='toy',yellow=zone==='yellow',run=zone==='run'
    const r=random()
    if(toy && (x%2===0||z%2===0))continue
    if(yellow && r<.42 && x!==9)continue
    if(run&&(x+z)%2!==0)continue
    const color=toy?0xadfff5:yellow?0xffedac:run?0xff5037:0x98eaff
    const intensity=toy?1.08:yellow?.82:run?.78:.96
    lamps.push({x:x*S,z:z*S,y:H-.18,color,intensity})
  }
  for(const {x,y,z} of stations)lamps.push({x,y:y+.5,z:z+.5,color:0x35ffdf,intensity:.98})
  lamps.push({x:9*S,y:2.55,z:22.9*S,color:0xffb45a,intensity:1.35})
  lamps.push({x:9*S,y:2.7,z:20.5*S,color:0xff2411,intensity:1.2})
  const g=new T.BufferGeometry(),p=[]
  for(let i=0;i<1100;i++)p.push(32*(random()-.5),H*random(),32*(random()-.5))
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  cloud=new T.Points(g,new T.PointsMaterial({size:.027,map:glowMap,blending:T.AdditiveBlending,opacity:.43,transparent:true,depthWrite:false}))
  scene.add(cloud)
}
function resize(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,1920/innerWidth))
  renderer.setSize(innerWidth,innerHeight,false)
}
export function render(time){
  uniforms.seconds.value=time
  cam.getWorldDirection(uniforms.front.value)
  cloud.position.set(cam.position.x,Math.sin(time)*.06,cam.position.z)
  cloud.rotation.y=time*.012
  renderer.autoClear=true
  renderer.render(scene,cam)
  renderer.autoClear=false
  renderer.clearDepth()
  renderer.render(foreground,cam)
}
function material(map,color,signal,baked=false){
  const key=[map?.id,color,signal,baked].join('-')
  if(materials.has(key))return materials.get(key)
  const defines={}
  if(map)defines.MAPPED=1
  if(baked)defines.BAKED=1
  if(map===maps.tile)defines.WET=1
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,defines,side:T.DoubleSide,
    uniforms:{...uniforms,image:{value:map},dye:{value:new T.Vector3(...rgb(color))},signal:{value:signal}}})
  materials.set(key,mat)
  return mat
}
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  parent.add(g);g.position.set(x,y,z);return g
}
export function mesh(parent,geo,color,x,y,z,map=null,lit=0){
  const obj=new T.Mesh(geo,material(map,color,lit))
  parent.add(obj);obj.position.set(x,y,z);return obj
}
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,22,14),plane=new T.PlaneGeometry()
export function box(parent,c,x,y,z,w,h,d,map,lit){
  const obj=mesh(parent,cube,c,x,y,z,map,lit)
  obj.scale.set(w,h,d);return obj
}
export function oval(parent,c,x,y,z,w,h,d,map,lit){
  const obj=mesh(parent,ball,c,x,y,z,map,lit)
  obj.scale.set(w,h,d);return obj
}
export function panel(parent,map,x,y,z,w,h,rot=0,lit=.48,c=0xffffff){
  const obj=mesh(parent,plane,c,x,y,z,map,lit)
  obj.scale.set(w,h,1);obj.rotation.y=rot;return obj
}
export function tube(parent,c,x,y,z,r,length,map,axis='y',top=r){
  const obj=mesh(parent,new T.CylinderGeometry(top,r,length,14),c,x,y,z,map)
  if(axis==='x')obj.rotation.z=Math.PI/2
  if(axis==='z')obj.rotation.x=Math.PI/2
  return obj
}
export function ring(parent,c,x,y,z,r,t,lit=0){
  return mesh(parent,new T.TorusGeometry(r,t,8,32),c,x,y,z,null,lit)
}
const glows=new Map()
export function glow(parent,c,x,y,z,size,opacity=.44){
  const key=c+'-'+opacity
  if(!glows.has(key))glows.set(key,new T.SpriteMaterial({color:c,map:glowMap,opacity,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  const o=new T.Sprite(glows.get(key))
  o.position.set(x,y,z);o.scale.set(size,size,1);parent.add(o);return o
}
const contact=new T.MeshBasicMaterial({color:0x000000,transparent:true,depthWrite:false,opacity:.97})
export function shadow(parent,x,z,w,d){
  contact.map=shadowMap
  const o=new T.Mesh(plane,contact)
  o.position.set(x,.013,z);o.scale.set(w,d,1);o.rotation.x=-Math.PI/2;parent.add(o)
  return o
}
function bakeLight(x,y,z,nx,ny,nz,local){
  let R=.105,G=.137,B=.143
  for(const l of local){
    const dx=l.x-x,dy=l.y-y,dz=l.z-z
    const dd=dx*dx+dy*dy+dz*dz
    if(dd>64)continue
    const f=Math.max(0,(nx*dx+ny*dy+nz*dz)/Math.sqrt(dd+.01))
    const gain=(.26+.74*f)*l.intensity*(1-dd/64)/(1+dd*.079)
    const color=rgb(l.color)
    R+=gain*color[0];G+=gain*color[1];B+=gain*color[2]
  }
  const tx=cell(x),tz=cell(z)
  let ao=1
  if(ny>.5||ny<-.5){
    const ax=x-tx*S,az=z-tz*S
    if(!tile(tx+Math.sign(ax),tz))ao*=1-.74*Math.pow(Math.abs(ax)/(S*.5),6)
    if(!tile(tx,tz+Math.sign(az)))ao*=1-.74*Math.pow(Math.abs(az)/(S*.5),6)
  }else ao=.46+.54*Math.min(1,y*1.8,(H-y)*2.7)
  return [R*ao,G*ao,B*ao]
}
const pos=new T.Vector3(),norm=new T.Vector3(),normalMatrix=new T.Matrix3()
function bake(obj){
  const {position,normal,uv}=obj.geometry.attributes
  const mat=obj.material, map=mat.uniforms.image.value, lit=mat.uniforms.signal.value
  const key=[map?.id,lit,Math.floor(obj.matrixWorld.elements[14]/18)].join('-')
  if(!groups.has(key))groups.set(key,{map,lit,p:[],n:[],u:[],s:[],indices:[]})
  const batch=groups.get(key),offset=batch.p.length/3
  const base=mat.uniforms.dye.value.toArray()
  normalMatrix.getNormalMatrix(obj.matrixWorld)
  const center=new T.Vector3().setFromMatrixPosition(obj.matrixWorld)
  const range=8+Math.max(obj.scale.x,obj.scale.y,obj.scale.z)*.72
  const local=lamps.filter(l=>(l.x-center.x)**2+(l.z-center.z)**2<range*range)
  for(let i=0;i<position.count;i++){
    pos.fromBufferAttribute(position,i).applyMatrix4(obj.matrixWorld)
    norm.fromBufferAttribute(normal,i).applyMatrix3(normalMatrix).normalize()
    const {x,y,z}=pos
    batch.p.push(x,y,z);batch.n.push(norm.x,norm.y,norm.z);batch.u.push(uv.getX(i),uv.getY(i))
    const illum=lit===1?[1,1,1]:bakeLight(x,y,z,norm.x,norm.y,norm.z,local)
    for(let k=0;k<3;k++)batch.s.push(base[k]*((1-lit)*illum[k]+lit))
  }
  const index=obj.geometry.index
  if(index)for(const j of index.array)batch.indices.push(offset+j)
  else for(let j=0;j<position.count;j++)batch.indices.push(offset+j)
}
export function buildWorld(decorate){
  const root=new T.Group()
  const surface=new T.PlaneGeometry(1,1,10,10)
  for(const {x,z,zone} of tiles.values()){
    const px=x*S,pz=z*S
    const yellow=zone==='yellow',toy=zone==='toy'
    const floor=mesh(root,surface,0xffffff,px,0,pz,yellow?maps.carpet:toy?maps.tile:maps.iron)
    floor.scale.set(S,S,1);floor.rotation.x=-Math.PI/2
    const roof=mesh(root,surface,yellow?0xffffff:0x595e5c,px,H,pz,yellow?maps.roof:maps.iron)
    roof.scale.set(S,S,1);roof.rotation.x=Math.PI/2
    for(const [dx,dz] of dirs){
      if(tile(x+dx,z+dz))continue
      const wall=mesh(root,surface,0xffffff,px+dx*S/2,H/2,pz+dz*S/2,yellow?maps.yellow:toy?maps.wall:maps.iron)
      wall.scale.set(S,H,1);wall.rotation.y=Math.atan2(-dx,-dz)
      if(!yellow&&!toy){
        const rail=group(root,px+dx*1.78,0,pz+dz*1.78)
        rail.rotation.y=wall.rotation.y
        box(rail,0x202c30,0,.9,0,S,.2,.1)
        box(rail,0xff6044,0,1.04,0,S,.04,.1,null,.68)
        box(rail,0x30393c,1.74,H/2,.05,.16,H,.16)
      }
    }
  }
  for(const {x,z,y,color} of lamps){
    if(y<H-.2)continue
    const {zone}=tile(cell(x),cell(z))
    const yel=zone==='yellow'
    box(root,0x353c3b,x,y+.08,z,1.71,.17,yel?.91:.66)
    box(root,color,x,y-.016,z,1.58,.045,yel?.8:.52,null,1)
    for(let j=-2;j<=2;j++)box(root,0x505147,x+j*.31,y-.041,z,.019,.01,yel?.81:.53)
    glow(scene,color,x,y-.1,z,3.8,.21)
  }
  decorate(root)
  root.updateMatrixWorld()
  root.traverse(obj=>{if(obj.isMesh)bake(obj)})
  for(const {p,n,u,s,indices,map,lit} of groups.values()){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(n,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(u,2))
    geo.setAttribute('shade',new T.Float32BufferAttribute(s,3))
    geo.setIndex(indices)
    const chunk=new T.Mesh(geo,material(map,0xffffff,lit,true))
    scene.add(chunk)
  }
  groups.clear()
}
