import * as T from './vendor/three.module.js'
import {scene,maps,buildWorld,group,box,oval,tube,ring,mesh,panel,shadow,glow} from './render'
import {S,H,cell,tile,tiles,stations,pads,gates,locks,lever,machine,path,dirs} from './level'
import {poster,sign,rng} from './art'
const rand=rng(597)
const steel=0x546064,black=0x161b1c,rust=0x913929,gold=0xe99532,cream=0xeed5a6,mint=0x55ffde,red=0xff381b
const items=[],doors=[],lights=[]
function bear(parent,x,y,z,c){
  const toy=group(parent,x,y,z)
  toy.rotation.y=(rand()-.5)*1.65
  toy.rotation.z=(rand()-.5)*.36
  oval(toy,c,0,.29,0,.23,.28,.17)
  oval(toy,c,0,.63,0,.286,.245,.235)
  oval(toy,cream,0,.58,.195,.126,.084,.06)
  oval(toy,black,0,.597,.254,.045,.028,.025)
  for(const k of [-1,1]){
    oval(toy,c,k*.214,.8,0,.1,.108,.08)
    oval(toy,black,k*.11,.68,.212,.032,.037,.022,null,.08)
    oval(toy,c,k*.15,.12,.116,.107,.122,.16)
    oval(toy,c,k*.209,.316,.034,.085,.17,.104).rotation.z=.45*k
    oval(toy,rust,k*.055,.435,.167,.071,.045,.04)
  }
}
function factory(root){
  const ad=poster()
  const factorySign=sign('乐 园 剧 场','HUSH   ★   FACTORY','#8c281c','#ffdf90')
  panel(root,factorySign,9*S,3,20.86*S,4.3,1.32,0,.72)
  for(const k of [-1,1]){
    for(const z of [21,23,25]){
      panel(root,ad,(9+k*3.493)*S,1.94,S*z,1.53,2.22,-k*Math.PI/2)
    }
    panel(root,ad,(9+k*2.12)*S,1.89,20.51*S,1.62,2.37)
    const x=(9+k*1.8)*S
    for(let i=0;i<4;i++){
      const xp=x+(i-1.5)*.31
      tube(root,i<2?rust:steel,xp,3.43,23.76*S,.118,19.5,maps.metal,'z')
      for(let j=0;j<8;j++)tube(root,black,xp,3.43,(21+j*.71)*S,.145,.075,null,'z')
    }
    box(root,steel,x,.72,23.8*S,2,.32,11.6,maps.iron)
    for(let j=0;j<29;j++)tube(root,0x424648,x,.91,23.8*S-5.6+j*.4,.19,1.85,maps.metal,'x')
    for(const s of [-1,1]) {
      box(root,gold,x+s*.98,1,23.8*S,.09,.35,11.58,maps.metal)
      for(const j of [-5.4,-2.8,0,2.8,5.4])box(root,steel,x+s*.89,.35,23.8*S+j,.16,.7,.16)
    }
    for(let i=0;i<6;i++){
      const z=23.8*S-5+i*1.88
      if(i%3===1){
        box(root,0xb38552,x,1.55,z,1.25,.9,1.08,maps.metal)
        box(root,0xa87c3d,x,1.56,z,.19,.91,1.1)
      }else bear(root,x,1.1,z,rand()<.5?0xbf7949:0xc09a69)
    }
    shadow(scene,x,23.8*S,4.1,16)
    for(let j=0;j<3;j++){
      const xx=S*(9+2.88*k),z=(21.77+1.67*j)*S
      box(root,0x374944,xx,1.25,z,1.54,2.5,1.82,maps.iron)
      for(let n=0;n<6;n++)box(root,0x152224,xx,.45+n*.09,z+.919,1.22,.05,.04)
      box(root,red,xx,2.08,z+.94,.63,.068,.03,null,1)
    }
    for(let j=0;j<3;j++){
      const x=(9+k*1.5)*S,z=(21.39+j*1.83)*S
      box(root,0x566164,x,H/2,z,.38,H,.42,maps.metal)
      box(root,0xffffff,x,.75,z,.425,1.1,.465,maps.stripe)
    }
  }
  for(const z of [21.6,23.06,25.16]){
    const span=7.1
    const triangle=new T.BufferGeometry()
    triangle.setAttribute('position',new T.Float32BufferAttribute([-.28,0,0,.28,0,0,0,-.435,.07],3))
    triangle.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));triangle.computeVertexNormals()
    for(let i=-11;i<=11;i++){
      const x=i*.622,y=3+.53*(x/span)**2
      const flag=group(root,S*9+x,y,z*S)
      flag.rotation.z=x*.021
      tube(flag,black,0,0,0,.014,.666,null,'x')
      mesh(flag,triangle,[rust,0xe5b346,0x288989,0xcc4531][(i+12)%4],0,0,0,maps.metal,.14)
    }
  }
  const desk=group(root,machine.x,0,machine.z)
  desk.scale.y=.82
  box(desk,0x5e2f1a,0,.63,0,1.6,1.18,.85,maps.metal)
  box(desk,gold,0,1.22,0,1.71,.09,.94,maps.metal)
  box(desk,black,0,1.44,0,1.41,.42,.65)
  for(let i=0;i<14;i++){
    box(desk,cream,-.59+i*.09,1.68,0,.078,.058,.53)
    if(i%3)box(desk,black,-.63+i*.09,1.74,-.11,.062,.099,.26)
  }
  for(const s of [-1,1])tube(desk,gold,.65*s,.67,.437,.043,1.04)
  panel(desk,sign('八音盒','WIND UP'),0,.75,.441,1.06,.48)
  shadow(scene,machine.x,machine.z,3.6,2.2)
  const stage=group(root,9*S,0,22.35*S)
  box(stage,0x193133,0,1.41,0,5.55,2.81,.7,maps.metal)
  for(const y of [.1,2.8])box(stage,gold,0,y,0,5.65,.085,.82)
  for(let i=-2;i<=2;i++)box(stage,black,i*.95,.63,.37,.81,.6,.05,maps.iron)
  for(let i=-8;i<=8;i++)oval(stage,i%2?red:gold,i*.323,2.67,.382,.052,.052,.045,null,.96)
  shadow(scene,9*S,22.35*S,8,3)
  for(const pad of pads){
    tube(root,black,pad.x,pad.y,pad.z-.08,.72,.32,maps.metal,'z')
    ring(root,gold,pad.x,pad.y,pad.z+.11,.667,.045,.3)
    panel(root,sign(pad.symbol,'','#172021','#ffdf88'),pad.x,pad.y,pad.z+.094,1.02,.78,0,.92)
  }
}
function corridors(root){
  const ad=poster(),office=sign('零 层','LEVEL   0','#6e4c20')
  const quiet=sign('保持安静','S C P   /   Δ 0 7','#741f14')
  const vents=sign('••••••','▰ ▰ ▰','#322d20','#827965')
  for(const {x,z,zone} of tiles.values()){
    if(zone==='yellow'){
      const wall=dirs.find(([dx,dz])=>!tile(x+dx,z+dz))
      if(!wall)continue
      const [dx,dz]=wall
      const s=group(root,(x+.496*dx)*S,0,(z+.496*dz)*S)
      s.rotation.y=Math.atan2(-dx,-dz)
      const r=rand()
      if(r<.08)panel(s,ad,0,1.77,0,1.32,1.89,0,.14)
      else if(r<.24)panel(s,r<.15?quiet:office,0,1.75,0,1.4,.7,0,.18)
      else if(r<.34)panel(s,vents,0,.61,0,.94,.43,0,.02)
      if(r>.85) {
        box(s,0x68421e,0,1.25,0,1.38,2.5,.092,maps.metal)
        box(s,0x372c1c,0,1.25,.056,1.21,2.36,.02,maps.metal)
        oval(s,gold,.48,1.05,.12,.05,.05,.09)
        panel(s,office,0,1.73,.072,.51,.25,0,.3)
      }
      if(z===17&&x===9)panel(s,office,0,1.97,.17,1.29,.73,0,.5)
    }
    if(zone==='lab'||zone==='run'){
      for(const k of [-1,1]) {
        const horiz=!!(tile(x+1,z)||tile(x-1,z))
        const pipes=group(root,x*S,0,z*S)
        if(horiz)pipes.rotation.y=Math.PI/2
        tube(pipes,k===1?steel:rust,1.34*k,3.3,0,.193,S,maps.metal,'z')
        tube(pipes,black,1.34*k,3.3,0,.235,.16,maps.metal,'z')
        box(pipes,0xb6ebce,1.45*k,.009,0,.089,.01,S,null,.59)
      }
    }
  }
  for(const p of stations){
    const g=group(root,p.x,0,p.z)
    box(g,0x344744,0,1.24,-.216,1,2.48,.48,maps.metal)
    box(g,0xe6a734,0,1.26,.023,.9,2.39,.042,maps.metal)
    box(g,black,0,1.25,.063,.81,2.18,.053)
    for(let i=0;i<6;i++)box(g,steel,0,.32+i*.095,.107,.63,.035,.064)
    panel(g,sign('回声  '+p.name,'SCP   /   Δ-07'),0,2.075,.094,.76,.39)
    shadow(scene,p.x,p.z,2.75,1.66)
    for(let i=0;i<3;i++)tube(g,black,(i-1)*.18,3,-.22,.048,1.4)
  }
  panel(root,sign('收 容 区','S C P    /    SITE 07'),9*S,2.94,5.67*S,2.65,.92,0,.93)
  for(const k of [-1,1]){
    panel(root,quiet,(9+1.492*k)*S,1.8,3.5*S,2.4,1.2,-k*Math.PI/2)
    for(let j=0;j<3;j++){
      const x=(9+1.25*k)*S,z=(3+j*.53)*S
      tube(root,0x3b6467,x,1.6,z,.62,3.2,maps.iron)
      for(const y of [.4,2.51,2.81])tube(root,y===2.51?mint:black,x,y,z,.644,.15)
    }
  }
  const code=sign('Δ – 07','SCP  /  收容失效','#281913','#ffb498')
  for(const [i,p] of path.entries()){
    const next=path[i+1]
    if(!next)continue
    const {x,z,dx,dz}=p
    const turn=i>0&&(path[i-1].dx!==dx||path[i-1].dz!==dz)
    const g=group(root,x*S,.022,z*S)
    g.rotation.y=Math.atan2(-dx,-dz)
    for(const k of [-1,1])box(g,mint,.238*k,0,0,.12,.013,.82,null,.95).rotation.y=.76*k
    if(turn){
      const old=path[i-1],a=group(root,(x+old.dx*.479)*S,1.78,(z+old.dz*.479)*S)
      a.rotation.y=Math.atan2(-old.dx,-old.dz)
      const right=dx*(-old.dz)+dz*old.dx>0
      panel(a,sign(right?'→ → →':'← ← ←','紧 急 疏 散','#034438','#baffce'),0,0,0,3.15,1.3,0,1)
      glow(scene,mint,(x+old.dx*.4)*S,1.8,(z+old.dz*.4)*S,3,.38)
    }else if(i%4===2)panel(g,code,1.78,1.91,0,1.94,.96,-Math.PI/2,.64)
  }
  panel(root,sign('安 全 出 口','E X I T','#126045'),6*S,1.9,-20.49*S,3.26,2.9,0,1)
  glow(scene,mint,6*S,1.64,-20.22*S,6,.85)
}
function shutter(root,g,i){
  const frame=group(root,g.x,0,g.z)
  for(const k of [-1,1]){
    box(frame,black,k*1.68,1.85,0,.26,H,.54)
    box(frame,0xffffff,k*1.68,1.75,.274,.224,3.5,.02,maps.stripe,.2)
    box(frame,red,k*1.66,2.66,.32,.16,.45,.08,null,1)
    glow(scene,red,g.x+k*1.66,2.66,g.z+.43,1.61,.46)
  }
  box(frame,black,0,3.54,0,S,.32,.64)
  const leaf=group(scene,g.x,0,g.z)
  doors.push(leaf)
  box(leaf,0x687878,0,1.75,0,3.19,3.5,.31,maps.iron)
  for(let j=0;j<13;j++)box(leaf,0x171e21,0,.1+j*.272,.158,3.2,.038,.034)
  box(leaf,0xffffff,0,.13,.176,3.2,.26,.05,maps.stripe,.34)
  const label=['舞台后门','等待静音','紧急释放','磁索开闸','磁索开闸'][i]
  panel(leaf,sign(label,i===0?'STAFF ONLY':i===1?'A  /  B  /  C':i===2?'E V A C':'P U L L','#4c1914'),0,2.6,.2,2.12,.81,0,.86)
}
export function setUp(){
  buildWorld(root=>{
    factory(root);corridors(root);gates.forEach((g,i)=>shutter(root,g,i))
  })
  for(const t of [machine,...pads,...stations,lever,...locks]){
    const isPad=pads.includes(t)
    const size=isPad?.56:t===machine?.157:.294
    const z=t.z+(t===machine?.365:isPad?.145:.165)
    const hub=group(scene,t.x,t.y,z)
    const on=group(hub),off=group(hub)
    for(const [o,c] of [[on,mint],[off,gold]]){
      ring(o,c,0,0,.021,size,.032,1)
      if(!isPad){
        tube(o,black,0,0,-.045,size,.11,null,'z')
        ring(o,c,0,0,.035,size*.48,.029,.98)
        box(o,c,0,0,.069,.049,size*.51,.065,null,.9)
      }
      glow(o,c,0,0,.092,size*4,.48)
    }
    items.push({t,hub,on,off})
  }
  for(let i=0;i<40;i++){
    const o=oval(scene,mint,0,0,0,.067,.036,.067,null,1)
    glow(o,mint,0,.07,0,5,.68)
    lights.push(o)
  }
}
export function updateSet(state,time){
  gates.forEach((g,i)=>{doors[i].position.y=g.open*3.56;doors[i].visible=g.open<.99})
  for(const {t,hub,on,off} of items){
    const pad=pads.includes(t), st=stations.includes(t)
    const active=pad?state.lastPad===t.i&&state.pulse>0:st?state.done.includes(t.i):t===machine?state.phase!=='start':false
    hub.visible=t.gate?!t.gate.up:t===lever?!gates[2].up:true
    on.visible=active;off.visible=!active
    hub.scale.setScalar(active?1+.033*Math.sin(time*15):1)
  }
}
export function guide(dots){
  for(let i=0;i<lights.length;i++){
    lights[i].visible=!!dots[i]
    if(dots[i])lights[i].position.set(dots[i].x,.065,dots[i].z)
  }
}
